# DevPulse

Personal developer intelligence hub with a React frontend and a separately hosted Spring Boot MVC service.

## Architecture

### Deployment topology

The frontend and backend are independent deployable units. The browser talks directly to the Spring Boot API; they never share a process.

```mermaid
graph TB
    subgraph Browser
        UI["React / TanStack Start<br/>(SPA)"]
    end

    subgraph Frontend["Frontend Host (Cloudflare Workers)"]
        CFW["TanStack Start SSR edge worker"]
        AskServer["src/lib/ai/code-flow.server.ts<br/>(Ask page — server only)"]
        ChatProxy["src/lib/ai/ollama-chat.server.ts<br/>(Chat proxy — server only)"]
    end

    subgraph Backend["Backend Host (Spring Boot — Java 21)"]
        Spring["Spring MVC API<br/>:8090 / api/v1"]
        Ollama["Ollama LLM<br/>(OLLAMA_BASE_URL)"]
    end

    subgraph External
        LovableGW["Lovable AI Gateway<br/>ai.gateway.lovable.dev"]
        Sources["RSS · DEV.to · Hacker News<br/>GitHub API · OSV"]
        SMTP["SMTP (optional)"]
    end

    DB[("PostgreSQL")]

    UI -- "HTTP REST + SSE<br/>credentials: include" --> CFW
    CFW -- "SSR / API routes" --> AskServer
    CFW -- "SSR / API routes" --> ChatProxy
    UI -- "CORS REST<br/>HttpOnly JWT cookie" --> Spring
    ChatProxy -- "POST /api/v1/chat<br/>forward JWT cookie" --> Spring
    AskServer -- "LOVABLE_API_KEY<br/>server-side only" --> LovableGW
    Spring -- "Spring AI ChatClient SSE" --> Ollama
    Spring --- DB
    Spring -- "Scheduled ingestion" --> Sources
    Spring -- "Password reset email" --> SMTP
```

### Authentication and request security

Every mutable request goes through a CSRF token fetch before the mutation is sent. The JWT travels only as an HttpOnly cookie — browser JavaScript never reads it.

```mermaid
sequenceDiagram
    participant B as Browser
    participant FE as Frontend (edge)
    participant API as Spring Boot API
    participant DB as PostgreSQL

    B->>API: GET /api/v1/auth/csrf
    API-->>B: { token } + XSRF-TOKEN cookie

    B->>API: POST /auth/login  {email, password}<br/>X-XSRF-TOKEN: <token>
    API->>DB: verify BCrypt password
    DB-->>API: user UUID
    API->>DB: INSERT auth_sessions (id, user_id, expires_at)
    API-->>B: Set-Cookie: devpulse_session=<JWT>  HttpOnly

    Note over B,API: Subsequent authenticated requests

    B->>API: GET /api/v1/feed<br/>Cookie: devpulse_session=<JWT>
    API->>API: JwtFilter: verify signature + issuer + expiry
    API->>DB: SELECT auth_sessions WHERE id=? AND expires_at > now()
    DB-->>API: 1 row
    API->>DB: parameterized content query
    DB-->>API: content rows
    API-->>B: JSON feed page

    Note over B,API: Logout

    B->>API: POST /auth/logout  X-XSRF-TOKEN: <token>
    API->>DB: DELETE auth_sessions WHERE id=?
    API-->>B: Set-Cookie: devpulse_session=  Max-Age=0
```

### Content ingestion pipeline

A scheduled job (or admin trigger) pulls items from configured sources, normalizes them, and persists each one in its own transaction. Duplicate URLs are silently skipped via `ON CONFLICT`.

```mermaid
flowchart TD
    Sched["@Scheduled job<br/>or POST /api/v1/admin/sync"] --> Guard{{"AtomicBoolean busy?"}}
    Guard -- "already running" --> Conflict["409 Conflict"]
    Guard -- "free" --> Select["SELECT enabled sources"]
    Select --> ForEach["For each source"]
    ForEach --> History["INSERT sync_history  status=RUNNING"]
    History --> Fetch["ExternalClient.fetch<br/>(timeout, redirect, size limits;<br/>reject private IPs)"]
    Fetch --> Adapter{Source type}
    Adapter -- "RSS / Atom" --> RSS["Rome SyndFeedInput → Raw[]"]
    Adapter -- "DEV.to" --> DEV["JSON articles → Raw[]"]
    Adapter -- "Hacker News" --> HN["Algolia API → Raw[]"]
    Adapter -- "GitHub Search" --> GH["GitHub API → Raw[]"]
    Adapter -- "GitHub Releases" --> REL["Releases API → Raw[]"]
    Adapter -- "OSV" --> OSV["OSV API → Raw[]"]
    RSS & DEV & HN & GH & REL & OSV --> Persist
    subgraph Persist["Per-item transaction"]
        Norm["ContentNormalizer<br/>(strip markup, normalize URL,<br/>fingerprint, match technologies)"]
        Insert["INSERT content_items<br/>ON CONFLICT (fingerprint) DO NOTHING"]
        Tags["INSERT content_tags"]
        Norm --> Insert --> Tags
    end
    Persist --> UpdateHistory["UPDATE sync_history  status=SUCCESS / FAILED"]
```

### Feed ranking and personalization

`ContentService.feed` reads up to 1 000 recent candidates, then `RelevanceService` scores each one against the signed-in user's preferences before sorting and paginating.

```mermaid
flowchart LR
    Req["GET /feed, /search, /saved,<br/>/history, /releases, /security"] --> Auth["JwtFilter<br/>→ user UUID principal"]
    Auth --> CS["ContentService.feed()"]
    CS --> SQL["Parameterized SQL<br/>category / source / since filters<br/>up to 1 000 candidates"]
    SQL --> Score["RelevanceService per item"]
    Score --> Factors["Selected topics · priority weight<br/>keywords · importance · discovery mode<br/>related topics · freshness"]
    Factors --> Mode{Discovery mode}
    Mode -- strict --> Strict["exclude unmatched<br/>unless keyword hits"]
    Mode -- related --> Related["allow connected technologies"]
    Mode -- explore --> Explore["permit unrelated items"]
    Strict & Related & Explore --> Filter["score = -1 → excluded"]
    Filter --> Sort["sort: relevant / newest / importance"]
    Sort --> Page["paginate → Page{items, total}"]
    Page --> Resp["JSON response to browser"]
```

### AI chat flow (/chat)

The edge worker proxies the browser's message to Spring Boot, which streams Ollama tokens back as SSE. The JWT cookie is forwarded to authenticate the request; CSRF is exempt for SSE.

```mermaid
sequenceDiagram
    participant B as Browser
    participant Proxy as ollama-chat.server.ts<br/>(edge worker)
    participant API as Spring Boot ChatController
    participant LLM as Ollama

    B->>Proxy: POST /api/ollama-chat  {message, history}<br/>Cookie: devpulse_session=<JWT>
    Proxy->>API: POST /api/v1/chat  {message, history}<br/>Cookie: devpulse_session=<JWT>
    API->>API: JwtFilter authenticates request
    API->>LLM: Spring AI ChatClient.stream()<br/>system prompt + history + message
    loop Token stream
        LLM-->>API: token chunk
        API-->>Proxy: SSE data: <token>
        Proxy-->>B: SSE data: <token>
    end
    API-->>Proxy: SSE event: done
    Proxy-->>B: SSE event: done
```

### Ask page AI flow (/ask)

The /ask page is grounded in `docs/CODE_FLOW.md` and `docs/INTEGRATION.md`. The `LOVABLE_API_KEY` stays on the server and never reaches the browser bundle.

```mermaid
sequenceDiagram
    participant B as Browser
    participant Server as code-flow.server.ts<br/>(edge worker)
    participant GW as Lovable AI Gateway<br/>ai.gateway.lovable.dev

    B->>Server: POST /api/code-flow-chat  {messages}
    Server->>Server: inject CODE_FLOW.md + INTEGRATION.md<br/>as system context
    Server->>GW: streamText  model: openai/gpt-6-astra<br/>Authorization: LOVABLE_API_KEY (server-side)
    loop Token stream
        GW-->>Server: streamed token
        Server-->>B: UI message stream response
    end
```

### Weekly digest

`DigestService` creates one reading list per user per week (Monday UTC key). The list is a snapshot of up to 30 relevant items from the previous seven days and is reused on subsequent requests for the same week.

```mermaid
flowchart TD
    Trigger["GET /api/v1/digests/weekly<br/>or Monday @Scheduled job"] --> Lookup["SELECT weekly_digests<br/>WHERE user_id=? AND week_start=?"]
    Lookup -- "exists" --> Return["return existing digest + items"]
    Lookup -- "new week" --> Create["INSERT weekly_digests<br/>(user_id, week_start)"]
    Create --> Feed["ContentService.feed()<br/>last 7 days · up to 30 items<br/>sort=relevant"]
    Feed --> Snapshot["INSERT digest_items<br/>ON CONFLICT DO NOTHING"]
    Snapshot --> Return
    Return --> Resp["JSON {id, weekStart, isRead, items}"]
```

## SDLC Diagrams

### 1. System Context (C4 Level 1)

```mermaid
C4Context
    title DevPulse — System Context

    Person(dev, "Developer / User", "Browses tech news, manages preferences, reads digests")
    Person(admin, "Administrator", "Manages content sources, triggers ingestion")

    System(devpulse_fe, "DevPulse Frontend", "React / TanStack Start SPA hosted on Lovable")
    System(devpulse_be, "DevPulse Backend", "Spring Boot 3 REST API — Java 21")
    SystemDb(postgres, "PostgreSQL", "Users, content, preferences, digests")

    System_Ext(rss, "RSS / Atom Feeds", "Spring Blog, PostgreSQL News, etc.")
    System_Ext(devto, "DEV.to API", "Tech articles by tag")
    System_Ext(hn, "Hacker News API", "Top stories")
    System_Ext(github, "GitHub API", "Repos, releases")
    System_Ext(osv, "OSV API", "Security advisories")
    System_Ext(smtp, "SMTP Server", "Password reset emails")

    Rel(dev, devpulse_fe, "Uses browser")
    Rel(admin, devpulse_be, "Admin API calls")
    Rel(devpulse_fe, devpulse_be, "HTTPS REST + HttpOnly cookie + CSRF")
    Rel(devpulse_be, postgres, "JDBC / JPA")
    Rel(devpulse_be, rss, "HTTP fetch")
    Rel(devpulse_be, devto, "HTTP fetch")
    Rel(devpulse_be, hn, "HTTP fetch")
    Rel(devpulse_be, github, "HTTP fetch (GitHub token)")
    Rel(devpulse_be, osv, "HTTP fetch")
    Rel(devpulse_be, smtp, "STARTTLS")
```

### 2. Container Diagram (C4 Level 2)

```mermaid
C4Container
    title DevPulse — Containers

    Person(user, "User")

    Container_Boundary(fe, "Frontend (Lovable / Vite)") {
        Container(router, "TanStack Router", "React", "URL → route file mapping, generated route tree")
        Container(ctx, "DevPulseProvider", "React Context", "Account, preferences, saved IDs, search state")
        Container(dashboard, "Dashboard", "React Component", "Feed display, pagination, filters")
        Container(api_client, "spring-api.ts", "TypeScript", "CSRF fetch, cookie transport, error mapping")
        Container(ai_server, "code-flow.server.ts", "TanStack server fn", "AI ask page — keeps key server-side")
    }

    Container_Boundary(be, "Backend (Spring Boot — Java 21)") {
        Container(security, "SecurityConfig + JwtFilter", "Spring Security", "CORS, CSRF, JWT validation, role auth")
        Container(auth_ctrl, "AuthController", "Spring MVC", "Register, login, logout, CSRF endpoint")
        Container(content_ctrl, "ContentController", "Spring MVC", "Feed, search, saved, history, detail")
        Container(pref_ctrl, "PreferenceController", "Spring MVC", "Read / write user technology preferences")
        Container(digest_ctrl, "DigestController", "Spring MVC", "Weekly reading list")
        Container(admin_ctrl, "AdminController", "Spring MVC", "Source management, manual sync trigger")
        Container(auth_svc, "AuthService + JwtService", "Spring Service", "BCrypt, JWT issue/revoke, session table")
        Container(content_svc, "ContentService", "Spring Service", "SQL filter → candidate window → scoring → page")
        Container(relevance, "RelevanceService", "Spring Service", "Per-item score based on preferences")
        Container(ingestion, "IngestionService", "Spring Service", "Scheduled / on-demand source pipeline")
        Container(normalizer, "ContentNormalizer", "Spring Service", "URL canonicalization, fingerprint, tag match")
        Container(ext_client, "ExternalClient", "Spring Service", "HTTP with timeout, redirect limit, retry")
    }

    ContainerDb(db, "PostgreSQL", "Relational DB", "Schema managed by Flyway migrations")

    Rel(user, router, "HTTPS")
    Rel(router, ctx, "wraps all routes")
    Rel(ctx, api_client, "calls")
    Rel(dashboard, api_client, "calls")
    Rel(ai_server, api_client, "calls")
    Rel(api_client, security, "HTTPS + cookie + X-XSRF-TOKEN")
    Rel(security, auth_ctrl, "routes /auth/**")
    Rel(security, content_ctrl, "routes /feed, /search, etc.")
    Rel(security, pref_ctrl, "routes /preferences")
    Rel(security, digest_ctrl, "routes /digest")
    Rel(security, admin_ctrl, "routes /admin/** (ADMIN role)")
    Rel(auth_ctrl, auth_svc, "delegates")
    Rel(content_ctrl, content_svc, "delegates")
    Rel(content_svc, relevance, "scores each candidate")
    Rel(pref_ctrl, content_svc, "triggers feed refresh")
    Rel(ingestion, ext_client, "fetches sources")
    Rel(ingestion, normalizer, "normalizes raw items")
    Rel(ingestion, db, "writes content, tags, sync history")
    Rel(auth_svc, db, "users, sessions, roles")
    Rel(content_svc, db, "JdbcTemplate parameterized queries")
```

### 3. Data Model (Entity-Relationship)

```mermaid
erDiagram
    users {
        UUID id PK
        VARCHAR email
        VARCHAR password_hash
        TIMESTAMPTZ created_at
    }
    roles {
        VARCHAR name PK
    }
    user_roles {
        UUID user_id FK
        VARCHAR role FK
    }
    auth_sessions {
        UUID id PK
        UUID user_id FK
        TIMESTAMPTZ expires_at
    }
    password_reset_tokens {
        VARCHAR token_hash PK
        UUID user_id FK
        TIMESTAMPTZ expires_at
    }
    user_settings {
        UUID user_id PK_FK
        VARCHAR discovery
        VARCHAR experience
        TIMESTAMPTZ updated_at
    }
    user_technology_preferences {
        UUID user_id FK
        BIGINT technology_id FK
        BOOLEAN priority
        BOOLEAN paused
    }
    user_keywords {
        UUID user_id FK
        VARCHAR keyword
    }
    technology_categories {
        BIGINT id PK
        VARCHAR name
    }
    technologies {
        BIGINT id PK
        VARCHAR name
        BIGINT category_id FK
    }
    related_technologies {
        BIGINT technology_id FK
        BIGINT related_id FK
    }
    content_sources {
        BIGINT id PK
        VARCHAR name
        VARCHAR type
        TEXT url
        VARCHAR technology
        BOOLEAN enabled
        TIMESTAMPTZ last_synced_at
    }
    content_items {
        UUID id PK
        VARCHAR title
        TEXT description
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
    user_read_history {
        UUID user_id FK
        UUID content_id FK
        TIMESTAMPTZ viewed_at
    }
    github_repositories {
        UUID content_id PK_FK
        VARCHAR full_name
        VARCHAR language
        BIGINT stars
        BIGINT forks
        TIMESTAMPTZ updated_at
    }
    technology_releases {
        UUID content_id PK_FK
        VARCHAR technology
        VARCHAR version
    }
    source_sync_history {
        BIGINT id PK
        BIGINT source_id FK
        TIMESTAMPTZ started_at
        TIMESTAMPTZ finished_at
        VARCHAR status
        INTEGER fetched
        INTEGER inserted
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

    users ||--o{ user_roles : "has"
    users ||--o{ auth_sessions : "has"
    users ||--o{ password_reset_tokens : "requests"
    users ||--|| user_settings : "has"
    users ||--o{ user_technology_preferences : "configures"
    users ||--o{ user_keywords : "adds"
    users ||--o{ user_saved_content : "saves"
    users ||--o{ user_read_history : "reads"
    users ||--o{ weekly_digests : "receives"
    roles ||--o{ user_roles : "assigned via"
    technologies ||--o{ user_technology_preferences : "tracked by"
    technologies ||--o{ content_technology_tags : "tags"
    technologies ||--o{ related_technologies : "related to"
    technology_categories ||--o{ technologies : "groups"
    content_sources ||--o{ content_items : "produces"
    content_sources ||--o{ source_sync_history : "logs"
    content_items ||--o{ content_technology_tags : "tagged with"
    content_items ||--o{ user_saved_content : "saved in"
    content_items ||--o{ user_read_history : "tracked in"
    content_items ||--o| github_repositories : "extends"
    content_items ||--o| technology_releases : "extends"
    content_items ||--o{ digest_items : "included in"
    weekly_digests ||--o{ digest_items : "contains"
```

### 4. Authentication Sequence

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant spring_api as spring-api.ts
    participant AuthController
    participant RateLimit as RateLimitService
    participant AuthService
    participant JwtService
    participant DB as PostgreSQL

    User->>Browser: Fill register / login form
    Browser->>spring_api: api("/auth/csrf", GET)
    spring_api->>AuthController: GET /api/v1/auth/csrf
    AuthController-->>spring_api: { token: "..." }
    spring_api->>AuthController: POST /api/v1/auth/login  X-XSRF-TOKEN + JSON body
    AuthController->>RateLimit: check(remoteAddr)
    RateLimit-->>AuthController: ok / throws 429
    AuthController->>AuthService: login(email, password)
    AuthService->>DB: SELECT user WHERE email = ?
    DB-->>AuthService: user row
    AuthService->>AuthService: BCrypt.matches(password, hash)
    AuthService-->>AuthController: UUID
    AuthController->>JwtService: issue(userId)
    JwtService->>DB: INSERT auth_sessions
    JwtService-->>AuthController: signed JWT (1h)
    AuthController-->>Browser: Set-Cookie: devpulse_session (HttpOnly) + JSON account

    Note over Browser: Cookie stored by browser,<br/>JS never reads it

    Browser->>spring_api: api("/users/me", GET)  [cookie auto-sent]
    spring_api->>AuthController: GET /api/v1/users/me
    Note over AuthController: JwtFilter validates signature,<br/>expiry, session record → sets principal
    AuthController->>AuthService: me(userId)
    AuthService->>DB: SELECT user + roles
    DB-->>AuthService: account DTO
    AuthService-->>Browser: { id, email, roles }
```

### 5. Personalized Feed Request Flow

```mermaid
sequenceDiagram
    participant Dashboard
    participant spring_api as spring-api.ts
    participant ContentController
    participant ContentService
    participant PreferenceService
    participant RelevanceService
    participant DB as PostgreSQL

    Dashboard->>spring_api: fetchFeed(filters, page)
    spring_api->>ContentController: GET /api/v1/feed?search=&sort=relevant&page=0&size=20
    Note over ContentController: JwtFilter already set principal UUID
    ContentController->>ContentService: feed(userId, search, category, source, important, sort, page, size, false, false, since)
    ContentService->>PreferenceService: get(userId)
    PreferenceService->>DB: SELECT settings + technologies + keywords
    DB-->>PreferenceService: preferences
    PreferenceService-->>ContentService: UserPreferences
    ContentService->>DB: parameterized SQL — up to 1000 recent candidates<br/>(category, source, search, since filters)
    DB-->>ContentService: candidate rows with tags
    loop each candidate
        ContentService->>RelevanceService: score(item, preferences)
        RelevanceService-->>ContentService: score + why (or -1 = excluded)
    end
    ContentService->>ContentService: filter excluded, sort, paginate
    ContentService-->>ContentController: Page { items, page, size, total }
    ContentController-->>Dashboard: JSON response
    Dashboard->>Dashboard: replace displayed items
```

### 6. Content Ingestion Pipeline (detailed)

```mermaid
flowchart TD
    A([Scheduled job every hour\nor ADMIN POST /admin/sync]) --> B{Busy flag set?}
    B -- Yes --> Z([Skip — overlap guard])
    B -- No --> C[Set busy = true\nLoad enabled content_sources]
    C --> D[For each source]
    D --> E[INSERT source_sync_history\nstatus=RUNNING]
    E --> F[ExternalClient.fetch URL]
    F --> G{Source type}
    G -- RSS/Atom --> H[Rome parser → Raw records]
    G -- DEV.to --> I[JSON articles → Raw records]
    G -- Hacker News --> J[Top stories → Raw records]
    G -- GitHub Search --> K[Repo JSON → Raw records]
    G -- GitHub Releases --> L[Release JSON → Raw records]
    G -- OSV --> M[Security advisory → Raw records]
    H & I & J & K & L & M --> N[For each Raw record]
    N --> O[ContentNormalizer\nStrip markup, canonicalize URL\nCompute fingerprint\nMatch technology names]
    O --> P{Fingerprint / URL\nalready exists?}
    P -- Yes → duplicate --> Q([Skip])
    P -- No --> R[INSERT content_items\nin own transaction]
    R --> S[INSERT content_technology_tags]
    S --> T{Category?}
    T -- GitHub Project --> U[INSERT github_repositories]
    T -- Release --> V[INSERT technology_releases]
    T -- Other --> W([Done for item])
    U & V --> W
    W --> X{More items?}
    X -- Yes --> N
    X -- No --> Y[UPDATE source_sync_history\nstatus=SUCCESS / FAILED\nfetched, inserted counts]
    Y --> D
    D -- All sources done --> AA[Clear busy flag]
```

### 7. Weekly Digest Generation

```mermaid
sequenceDiagram
    participant Scheduler
    participant DigestController
    participant DigestService
    participant ContentService
    participant DB as PostgreSQL

    Note over Scheduler: Monday UTC — fires for all users
    Scheduler->>DigestService: weekly(userId) for each user

    alt Manual request
        DigestController->>DigestService: weekly(userId)
    end

    DigestService->>DB: SELECT weekly_digests WHERE user_id=? AND week_start=Monday
    alt Digest already exists
        DB-->>DigestService: existing digest
        DigestService-->>DigestController: return existing
    else First run this week
        DigestService->>ContentService: feed(userId, last 7 days, up to 30 items)
        ContentService-->>DigestService: scored + ranked items
        DigestService->>DB: INSERT weekly_digests
        DigestService->>DB: INSERT digest_items (position ordered)
        DigestService-->>DigestController: new digest
    end
```

### 8. Security Filter Chain

```mermaid
flowchart LR
    REQ([Incoming Request]) --> CORS[CORS Filter\ncheck Origin against allowed-origins]
    CORS --> CSRF{Unsafe method?\nPOST PUT DELETE}
    CSRF -- Yes --> CSRFV[Validate X-XSRF-TOKEN header\nagainst cookie value]
    CSRF -- No GET --> JWT
    CSRFV -- Invalid --> R403([403 Forbidden])
    CSRFV -- Valid --> JWT[JwtFilter\nRead devpulse_session cookie]
    JWT --> JWTV{Token present?}
    JWTV -- No --> AUTHZ
    JWTV -- Yes --> JWTCHECK[Validate signature\nCheck expiry\nLook up auth_sessions in DB\nLoad user UUID + roles]
    JWTCHECK -- Invalid/Expired --> AUTHZ
    JWTCHECK -- Valid --> SEC[Set Spring\nSecurityContext principal]
    SEC --> AUTHZ[Authorization rules]
    AUTHZ --> PUB{"/auth/**"\nor /health?}
    PUB -- Yes --> CTRL([Controller])
    PUB -- No --> ADMIN{"/admin/**"?}
    ADMIN -- Yes --> ROLECHECK{Has ADMIN role?}
    ROLECHECK -- No --> R403B([403 Forbidden])
    ROLECHECK -- Yes --> CTRL
    ADMIN -- No --> AUTHENTICATED{Authenticated?}
    AUTHENTICATED -- No --> R401([401 Unauthorized])
    AUTHENTICATED -- Yes --> CTRL
```

### 9. Frontend Component & State Flow

```mermaid
flowchart TD
    ROUTER[router.tsx\nTanStack Router + QueryClient] --> ROOT[__root.tsx\nDocument shell + DevPulseProvider]
    ROOT --> OUTLET[Outlet — leaf route]

    OUTLET --> IDX[index.tsx → Dashboard view=feed]
    OUTLET --> LATEST[latest.tsx → Dashboard view=latest]
    OUTLET --> SAVED[saved.tsx → Dashboard view=saved]
    OUTLET --> HIST[history.tsx → Dashboard view=history]
    OUTLET --> GITHUB[github.tsx → Dashboard view=github]
    OUTLET --> RELEASES[releases.tsx → Dashboard view=releases]
    OUTLET --> SECURITY[security.tsx → Dashboard view=security]
    OUTLET --> DIGEST[digest.tsx → Digest page]
    OUTLET --> SETTINGS[settings.tsx → Settings + Tech panel]
    OUTLET --> ASK[ask.tsx → AI page]
    OUTLET --> RESET[reset-password.tsx]

    IDX & LATEST & SAVED & HIST & GITHUB & RELEASES & SECURITY --> DASH[devpulse-dashboard.tsx\nLocal: modal, filters, page\nShared: topic/saved state from context]

    ROOT --> CTX[devpulse-context.tsx\nDevPulseProvider]
    CTX -->|account| ACCT[account\nemail / roles]
    CTX -->|preferences| PREFS[preferences\ntechnologies / discovery\nkeywords / experience]
    CTX -->|saved IDs| SAVED_IDS[savedIds Set]
    CTX -->|history IDs| HIST_IDS[historyIds Set]
    CTX -->|search| SEARCH[searchQuery string]

    DASH --> SPRING[spring-api.ts\napi helper with CSRF + cookie]
    CTX --> SPRING
    ASK --> AI_SERVER[code-flow.server.ts\nServer fn — LOVABLE_API_KEY stays server-side]
    AI_SERVER --> SPRING
```

### 10. Deployment & Runtime Architecture

```mermaid
flowchart TD
    subgraph Lovable ["Lovable Platform (hosted SPA)"]
        FE[React / TanStack Start\nbuilt by Vite\nENV: VITE_API_BASE_URL]
    end

    subgraph Java ["Java Host (self-managed)"]
        BE[Spring Boot 3\nJava 21\nport 8090]
        ENV[Env / Secrets Manager\nDB_URL, JWT_SECRET\nGITHUB_TOKEN, SMTP creds]
        BE --> ENV
    end

    subgraph DB ["Database Host"]
        PG[(PostgreSQL\nFlyway-managed schema)]
    end

    subgraph External ["External APIs"]
        RSS_SRC[RSS / Atom feeds]
        DEVTO_SRC[DEV.to]
        HN_SRC[Hacker News]
        GH_SRC[GitHub API]
        OSV_SRC[OSV API]
    end

    USER([Browser]) -->|HTTPS| FE
    FE -->|HTTPS REST\ncredentials: include| BE
    BE -->|JDBC| PG
    BE -->|HTTPS scheduled fetch| RSS_SRC
    BE -->|HTTPS scheduled fetch| DEVTO_SRC
    BE -->|HTTPS scheduled fetch| HN_SRC
    BE -->|HTTPS scheduled fetch\n+ Bearer token| GH_SRC
    BE -->|HTTPS scheduled fetch| OSV_SRC

    note1[VITE_API_BASE_URL\npublic — no secrets]
    note2[app.allowed-origins\nwhitelists FE domain for CORS]
    FE -.->|configured via| note1
    BE -.->|configured via| note2
```

### 11. Test Coverage Map

```mermaid
mindmap
  root((DevPulse Tests))
    Frontend Unit
      devpulse.test.ts
        Sample filter helpers
        Bookmark state helpers
      spring_api.test.ts
        api() CSRF fetch flow
        Error mapping 401 403 503
      app_routing.test.tsx
        Home URL resolves to a page
    Backend Unit (no DB)
      RulesTest.java
        Relevance ranking
        Content normalization
        JWT rejection scenarios
        Pagination logic
    Backend Failure
      IngestionFailureTest.java
        Unavailable source → FAILED status
        No invented content on failure
    Backend Integration (needs PostgreSQL + network)
      BackendIntegrationTest.java
        Registration and login flow
        Role authorization
        Logout session revocation
        Preference persistence
        Feed deduplication
        Owner isolation (user A cannot see user B data)
        External source ingestion
```

## SDLC Roadmap

| Status | Milestone                                                                                                                                                                                                         |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ✅     | Add 3,697 line-by-line explanations across 43 DevPulse frontend and Java application files; source equivalence verified, 20 tests passed, and preview selection/save/detail flow verified without runtime errors. |
| ✅     | Add detailed inline explanations and a reading guide for the frontend and Spring Boot flow; 10 frontend and 10 Java tests passed, code-equivalence checks and preview save/detail flow verified.                  |
| ✅     | Phase 1 frontend increment: Interactive dark dashboard, technology selection, search, saved items and mobile navigation; seven tests passed and preview flow verified.                                            |
| ✅     | Create a separately deployable Java 21 / Spring Boot / PostgreSQL backend, Flyway schema, security and preferences.                                                                                               |
| ✅     | Implement and execute real GitHub, DEV.to, Hacker News, RSS/Atom and OSV ingestion; all ten configured sources returned SUCCESS.                                                                                  |
| ✅     | Implement server-side personalization, search, bookmarks, releases, security and deterministic weekly reading-list digests.                                                                                       |
| ✅     | Connect frontend authentication and live views without redesigning the interface; live-origin mode verified locally.                                                                                              |
| ✅     | Execute 15 Java tests and an authenticated end-to-end flow; provide Windows setup, Docker configuration and served OpenAPI documentation.                                                                         |
| ✅     | AI "Ask the Code Flow" page grounded in the documented flow.                                                                                                                                                      |
| ⏳     | Production hosting — requires a separate Java-capable deployment, not supplied by Lovable hosting.                                                                                                                |
| ⏳     | SMTP delivery verification — requires externally configured mail credentials and explicit activation.                                                                                                             |
| ⏳     | Docker execution verification — Docker is unavailable in this sandbox; configuration and Java packaging were checked separately.                                                                                  |

## Documentation

| Document                                     | Description                                                                   |
| -------------------------------------------- | ----------------------------------------------------------------------------- |
| [Product](docs/product.md)                   | Vision, features, user journeys, delivery roadmap                             |
| [Design](docs/design.md)                     | Architecture decisions, component breakdown, API contract, data model         |
| [Security](docs/security.md)                 | Threat model, authentication design, security controls, SDLC security process |
| [SDLC Diagrams](docs/SDLC_DIAGRAMS.md)       | Full set of architecture and flow diagrams (C4, ER, sequence, flowcharts)     |
| [Code Flow guide](docs/CODE_FLOW.md)         | File-by-file reading guide with inline explanations                           |
| [API Integration guide](docs/INTEGRATION.md) | Running the frontend and Spring Boot backend together                         |
| [Backend setup](backend/README.md)           | Java build, database setup, environment variables                             |

## Understand the code

Start with [the code-flow reading guide](docs/CODE_FLOW.md). Application files include detailed comments for startup, navigation, authentication, preferences, feed ranking, bookmarks, source ingestion, and weekly digests. See [backend setup](backend/README.md) and [API integration](docs/INTEGRATION.md) for running the two parts together.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/e12da7d2-402a-42da-a213-e7a583cd8379).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
