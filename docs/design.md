# DevPulse — Design Document

> Architecture decisions, component breakdown, and data flow for the DevPulse frontend and Spring Boot backend.

---

## System Overview

DevPulse is a two-tier application. The browser talks to a React / TanStack Start SPA hosted on Lovable. The SPA makes CORS requests to a separately hosted Spring Boot 3 / Java 21 REST API. They share no process and deploy independently.

---

## Architecture Decision Records

| #   | Decision                                | Rationale                                                                                                                                                      |
| --- | --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Separate frontend and backend hosts** | Lovable cannot execute Java. The backend deploys on any Java-capable host (bare metal, Docker, Railway).                                                       |
| 2   | **HttpOnly JWT cookie**                 | Browser JavaScript never reads the token, eliminating XSS-based token theft.                                                                                   |
| 3   | **CSRF double-submit**                  | Pairs with HttpOnly cookies. The browser fetches a token from `/auth/csrf` and echoes it in `X-XSRF-TOKEN`.                                                    |
| 4   | **Parameterized JDBC for feed queries** | The candidate window (up to 1 000 rows) with dynamic filters is simpler and safer in raw SQL than through JPA JPQL. JPA handles entities (users, preferences). |
| 5   | **Server-side relevance scoring**       | Scoring in Java keeps the algorithm out of the browser, allows access to full preference graphs, and avoids shipping raw candidate rows over the wire.         |
| 6   | **TanStack Start SSR for AI pages**     | `LOVABLE_API_KEY` and Ollama proxy logic run as server functions — they are never bundled into the browser build.                                              |
| 7   | **Flyway for schema management**        | Deterministic, ordered migrations with rollback tracking. Schema history is in `flyway_schema_history`.                                                        |
| 8   | **AtomicBoolean ingestion guard**       | Prevents overlapping ingestion runs without requiring a distributed lock (acceptable for a single-instance backend).                                           |

---

## Component Breakdown

### Frontend

```
src/
├── routes/
│   ├── __root.tsx          # Document shell, DevPulseProvider wraps all routes
│   ├── index.tsx           # /        → Dashboard (feed view)
│   ├── latest.tsx          # /latest  → Dashboard (latest view)
│   ├── saved.tsx           # /saved   → Dashboard (saved view)
│   ├── history.tsx         # /history → Dashboard (history view)
│   ├── github.tsx          # /github  → Dashboard (github view)
│   ├── releases.tsx        # /releases→ Dashboard (releases view)
│   ├── security.tsx        # /security→ Dashboard (security view)
│   ├── digest.tsx          # /digest  → Weekly digest page
│   ├── settings.tsx        # /settings→ Preferences + technology panel
│   ├── ask.tsx             # /ask     → AI code-flow assistant
│   └── reset-password.tsx  # /reset-password
├── components/
│   └── devpulse-dashboard.tsx  # Main feed UI, filters, pagination, modals
├── context/
│   └── devpulse-context.tsx    # Account, preferences, savedIds, historyIds, searchQuery
└── lib/
    ├── spring-api.ts           # CSRF fetch, cookie transport, error mapping
    └── ai/
        ├── code-flow.server.ts     # /ask — grounded AI, LOVABLE_API_KEY server-side
        └── ollama-chat.server.ts   # /chat — Ollama proxy, forwards JWT cookie
```

### Backend

```
backend/src/main/java/com/devpulse/
├── security/
│   ├── SecurityConfig.java     # CORS, CSRF, filter chain, role-based authz
│   └── JwtFilter.java          # Reads cookie, validates JWT, sets principal
├── auth/
│   ├── AuthController.java     # /auth/login, /auth/logout, /auth/csrf, /auth/register
│   ├── AuthService.java        # BCrypt verify, session management
│   └── JwtService.java         # Issue / revoke signed JWTs, session table writes
├── content/
│   ├── ContentController.java  # /feed, /search, /saved, /history, /releases, /security
│   ├── ContentService.java     # SQL candidate window → scoring → pagination
│   └── RelevanceService.java   # Per-item score against UserPreferences
├── preferences/
│   └── PreferenceController.java  # GET/PUT /preferences
├── ingestion/
│   ├── IngestionService.java   # Scheduler + per-source orchestration
│   ├── ExternalClient.java     # HTTP with timeout, redirect limits, private-IP guard
│   ├── ContentNormalizer.java  # Strip markup, canonicalize URL, fingerprint, tag match
│   └── adapters/               # RSS, DEV.to, HN, GitHub, OSV adapters
├── digest/
│   └── DigestService.java      # Weekly snapshot logic
└── admin/
    └── AdminController.java    # Source management, manual sync trigger
```

---

## SDLC — Design Diagrams

### Deployment Topology

```mermaid
flowchart TD
    subgraph Lovable ["Lovable Platform"]
        FE[React / TanStack Start\nbuilt by Vite]
    end

    subgraph JavaHost ["Java Host (self-managed)"]
        BE[Spring Boot 3 — Java 21\nport 8090]
        ENV[Environment / Secrets\nDB_URL · JWT_SECRET\nGITHUB_TOKEN · SMTP]
        BE --> ENV
    end

    subgraph DBHost ["Database Host"]
        PG[(PostgreSQL\nFlyway schema)]
    end

    subgraph External
        RSS[RSS / Atom]
        DEVTO[DEV.to]
        HN[Hacker News]
        GH[GitHub API]
        OSV[OSV API]
        SMTP_EXT[SMTP]
    end

    USER([Browser]) -->|HTTPS| FE
    FE -->|HTTPS REST\ncredentials: include| BE
    BE -->|JDBC| PG
    BE -->|HTTPS scheduled| RSS & DEVTO & HN & GH & OSV
    BE -->|STARTTLS| SMTP_EXT
```

### C4 Container Diagram

```mermaid
C4Container
    title DevPulse — Containers

    Person(user, "User / Developer")

    Container_Boundary(fe, "Frontend (Lovable / Vite)") {
        Container(router, "TanStack Router", "React", "Route tree, URL → component mapping")
        Container(ctx, "DevPulseProvider", "React Context", "Account, preferences, saved IDs, search state")
        Container(dashboard, "Dashboard", "React Component", "Feed, filters, pagination, modals")
        Container(api_client, "spring-api.ts", "TypeScript", "CSRF fetch, cookie transport, error codes")
        Container(ai_server, "code-flow.server.ts", "Server function", "AI ask page — LOVABLE_API_KEY stays server-side")
    }

    Container_Boundary(be, "Backend (Spring Boot — Java 21)") {
        Container(security, "SecurityConfig + JwtFilter", "Spring Security", "CORS · CSRF · JWT · role authz")
        Container(content_ctrl, "ContentController", "Spring MVC", "Feed, search, saved, history, detail")
        Container(auth_ctrl, "AuthController", "Spring MVC", "Register, login, logout, CSRF")
        Container(ingestion, "IngestionService", "Spring Service", "Scheduled multi-source pipeline")
        Container(content_svc, "ContentService", "Spring Service", "SQL candidates → score → paginate")
        Container(relevance, "RelevanceService", "Spring Service", "Per-item preference scoring")
        Container(normalizer, "ContentNormalizer", "Spring Service", "Fingerprint, strip markup, tag match")
        Container(ext_client, "ExternalClient", "Spring Service", "HTTP with timeout + private-IP guard")
    }

    ContainerDb(db, "PostgreSQL", "Relational", "Flyway-managed schema")

    Rel(user, router, "HTTPS")
    Rel(router, ctx, "wraps routes")
    Rel(ctx, api_client, "calls")
    Rel(dashboard, api_client, "calls")
    Rel(api_client, security, "HTTPS + cookie + X-XSRF-TOKEN")
    Rel(security, auth_ctrl, "/auth/**")
    Rel(security, content_ctrl, "/feed · /search · /saved")
    Rel(ingestion, ext_client, "fetches")
    Rel(ingestion, normalizer, "normalizes")
    Rel(ingestion, db, "writes")
    Rel(content_svc, relevance, "scores each item")
    Rel(content_svc, db, "parameterized SQL")
```

### Database Entity-Relationship Diagram

```mermaid
erDiagram
    users {
        UUID id PK
        VARCHAR email
        VARCHAR password_hash
        TIMESTAMPTZ created_at
    }
    auth_sessions {
        UUID id PK
        UUID user_id FK
        TIMESTAMPTZ expires_at
    }
    user_technology_preferences {
        UUID user_id FK
        BIGINT technology_id FK
        BOOLEAN priority
        BOOLEAN paused
    }
    technologies {
        BIGINT id PK
        VARCHAR name
        BIGINT category_id FK
    }
    technology_categories {
        BIGINT id PK
        VARCHAR name
    }
    content_sources {
        BIGINT id PK
        VARCHAR name
        VARCHAR type
        TEXT url
        BOOLEAN enabled
    }
    content_items {
        UUID id PK
        VARCHAR title
        TEXT canonical_url
        VARCHAR fingerprint
        BIGINT source_id FK
        TIMESTAMPTZ published_at
        VARCHAR category
        BOOLEAN important
    }
    content_technology_tags {
        UUID content_id FK
        BIGINT technology_id FK
    }
    user_saved_content {
        UUID user_id FK
        UUID content_id FK
        TIMESTAMPTZ created_at
    }
    weekly_digests {
        UUID id PK
        UUID user_id FK
        DATE week_start
        BOOLEAN is_read
    }
    digest_items {
        UUID digest_id FK
        UUID content_id FK
        INTEGER position
    }
    source_sync_history {
        BIGINT id PK
        BIGINT source_id FK
        TIMESTAMPTZ started_at
        VARCHAR status
        INTEGER fetched
        INTEGER inserted
    }

    users ||--o{ auth_sessions : has
    users ||--o{ user_technology_preferences : configures
    users ||--o{ user_saved_content : saves
    users ||--o{ weekly_digests : receives
    technologies ||--o{ user_technology_preferences : tracked_by
    technologies ||--o{ content_technology_tags : tags
    technology_categories ||--o{ technologies : groups
    content_sources ||--o{ content_items : produces
    content_sources ||--o{ source_sync_history : logs
    content_items ||--o{ content_technology_tags : tagged_with
    content_items ||--o{ user_saved_content : saved_in
    content_items ||--o{ digest_items : included_in
    weekly_digests ||--o{ digest_items : contains
```

### Feed Ranking Flow

```mermaid
flowchart LR
    Req[GET /feed] --> Auth[JwtFilter sets principal UUID]
    Auth --> CS[ContentService.feed]
    CS --> SQL[Parameterized SQL\nup to 1 000 candidates]
    SQL --> Loop[For each candidate]
    Loop --> Score[RelevanceService.score\nitem × preferences]
    Score --> Mode{Discovery mode}
    Mode -- strict --> S[Exclude unless\nkeyword hit]
    Mode -- related --> R[Allow connected\ntechnologies]
    Mode -- explore --> E[Permit any item]
    S & R & E --> Filter{score = -1?}
    Filter -- Yes --> Drop[Dropped]
    Filter -- No --> Keep[Kept]
    Keep --> Sort[Sort: relevant / newest / importance]
    Sort --> Page[Paginate → Page response]
```

### Frontend State Architecture

```mermaid
flowchart TD
    ROUTER[TanStack Router\nrouter.tsx] --> ROOT[__root.tsx\nDevPulseProvider wraps all routes]
    ROOT --> ROUTES[Leaf routes\nindex · saved · history · etc.]
    ROUTES --> DASH[devpulse-dashboard.tsx\nLocal: modal · filters · page\nShared: topic · saved from context]

    ROOT --> CTX[devpulse-context.tsx]
    CTX --> ACCT[account: email · roles]
    CTX --> PREFS[preferences: technologies\ndiscovery · keywords]
    CTX --> SAVED_IDS[savedIds Set]
    CTX --> HIST_IDS[historyIds Set]
    CTX --> SEARCH[searchQuery string]

    DASH --> API[spring-api.ts\nCSRF + cookie transport]
    CTX --> API
```

### Ingestion Pipeline

```mermaid
flowchart TD
    Trigger([Scheduled / ADMIN POST]) --> Guard{Busy?}
    Guard -- Yes --> Skip([409 skip])
    Guard -- No --> Load[Load enabled sources]
    Load --> ForEach[For each source]
    ForEach --> Log[INSERT sync_history RUNNING]
    Log --> Fetch[ExternalClient.fetch\ntimeout · redirect · private-IP guard]
    Fetch --> Adapt{Source type}
    Adapt -- RSS/Atom --> A[Rome parser]
    Adapt -- DEV.to --> B[JSON articles]
    Adapt -- Hacker News --> C[Algolia API]
    Adapt -- GitHub Search --> D[Repo JSON]
    Adapt -- GitHub Releases --> E[Releases JSON]
    Adapt -- OSV --> F[Security advisories]
    A & B & C & D & E & F --> Norm[ContentNormalizer\nstrip · canonicalize · fingerprint · tag]
    Norm --> Dedup{Fingerprint exists?}
    Dedup -- Yes --> Skip2([Skip duplicate])
    Dedup -- No --> Insert[INSERT content_items + tags]
    Insert --> UpdateLog[UPDATE sync_history SUCCESS/FAILED]
    UpdateLog --> ForEach
```

---

## API Contract Summary

All API routes are under `/api/v1`. The base URL is configured via `VITE_API_BASE_URL`.

| Method     | Path              | Auth                | Description                       |
| ---------- | ----------------- | ------------------- | --------------------------------- |
| `GET`      | `/auth/csrf`      | None                | Fetch CSRF token                  |
| `POST`     | `/auth/register`  | None                | Create account                    |
| `POST`     | `/auth/login`     | None + CSRF         | Authenticate, set HttpOnly cookie |
| `POST`     | `/auth/logout`    | Cookie + CSRF       | Revoke session                    |
| `GET`      | `/users/me`       | Cookie              | Current user account              |
| `GET`      | `/feed`           | Cookie              | Personalized ranked feed          |
| `GET`      | `/search`         | Cookie              | Full-text search                  |
| `GET`      | `/saved`          | Cookie              | Bookmarked items                  |
| `GET`      | `/history`        | Cookie              | Read history                      |
| `GET`      | `/releases`       | Cookie              | Technology release items          |
| `GET`      | `/security`       | Cookie              | Security advisory items           |
| `GET/PUT`  | `/preferences`    | Cookie              | Technology preferences            |
| `GET`      | `/digests/weekly` | Cookie              | Weekly digest                     |
| `GET/POST` | `/admin/sources`  | Cookie + ADMIN role | Manage sources                    |
| `POST`     | `/admin/sync`     | Cookie + ADMIN role | Trigger ingestion                 |

---

## Related Documents

- [Product document](product.md) — user stories, goals, and roadmap
- [Security document](security.md) — threat model and security controls
- [SDLC Diagrams](SDLC_DIAGRAMS.md) — full diagram set
- [Code Flow guide](CODE_FLOW.md) — file-by-file reading guide
- [API Integration guide](INTEGRATION.md) — running both tiers together
- [README](../README.md) — project overview
