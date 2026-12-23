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
