# DevPulse — Code Flow

All diagrams. Each page section shows the actual route file, every React component rendered on that page, and every backend service + Spring controller that gets called, with the trigger that initiates each call.

---

## 0. Application Shell (every page)

Every route is wrapped by this shell. It runs once on load, restores the session, and shares state to all child pages via React context.

```mermaid
flowchart TD
    Browser([Browser navigates to any URL]) --> Router[router.tsx\nTanStack Router + QueryClient]
    Router --> Root[__root.tsx\nRootComponent]
    Root --> QCP[QueryClientProvider\n@tanstack/react-query]
    QCP --> DPP[DevPulseProvider\ndevpulse-context.tsx]

    DPP -->|on mount — checks VITE_API_BASE_URL| ModeCheck{API origin configured?}
    ModeCheck -- No --> Preview[Preview mode\nIn-memory sample data\nNo API calls made]
    ModeCheck -- Yes --> LiveMode[Live mode\nsetLive = true]

    LiveMode -->|trigger: live = true| Reload[reload\ndevpulse-context.tsx]

    Reload -->|GET /api/v1/users/me| MeCtrl[AuthController\nGET /users/me]
    MeCtrl --> AuthSvc[AuthService.me\nSELECT user + roles]
    AuthSvc --> DB[(PostgreSQL\nusers · roles)]

    Reload -->|GET /api/v1/preferences| PrefCtrl[PreferenceController\nGET /preferences]
    PrefCtrl --> PrefSvc[PreferenceService.get\nSELECT settings + technologies + keywords]
    PrefSvc --> DB

    Reload -->|GET /api/v1/saved/ids| ContentCtrl1[ContentController\nGET /saved/ids]
    ContentCtrl1 --> ContentSvc1[ContentService\nSELECT user_saved_content ids]
    ContentSvc1 --> DB

    Reload -->|GET /api/v1/history/ids| ContentCtrl2[ContentController\nGET /history/ids]
    ContentCtrl2 --> ContentSvc2[ContentService\nSELECT user_read_history ids]
    ContentSvc2 --> DB

    DPP --> Outlet[Outlet — leaf route renders here]

    style Preview fill:#2a2a2a,color:#aaa
    style LiveMode fill:#1a3a2a,color:#9f9
```

---

## 1. Login / Register (shown when unauthenticated in live mode)

**Route file:** `src/routes/__root.tsx` renders `AccountForm` via `devpulse-dashboard.tsx` when `state.live && !state.account`.
**Dedicated reset URL:** `src/routes/reset-password.tsx` renders `AccountForm` with `reset` prop.

```mermaid
flowchart TD
    Guard{state.live\nand no account?} -- Yes --> AF[AccountForm\ndevpulse-auth.tsx]

    AF --> EmailInput[Email input]
    AF --> PasswordInput[Password input]
    AF --> ToggleMode[Toggle: Sign in / Create account]

    subgraph On Submit — trigger: form submit button
        AF -->|spring-api.ts api POST| CSRF1[GET /api/v1/auth/csrf\nfetch CSRF token]
        CSRF1 -->|POST /api/v1/auth/login or /auth/register\nX-XSRF-TOKEN header| AuthCtrl[AuthController\nPOST /auth/login\nor /auth/register]
        AuthCtrl --> RateLimit[RateLimitService\ncheck IP]
        RateLimit --> AuthSvc[AuthService\nBCrypt.matches · session INSERT]
        AuthSvc --> JwtSvc[JwtService\nINSERT auth_sessions\nsign JWT 1h]
        JwtSvc --> DB[(PostgreSQL)]
        AuthCtrl -->|Set-Cookie devpulse_session HttpOnly| Browser([Browser stores cookie\nJS never reads it])
    end

    subgraph After auth — trigger: authenticate resolves
        Browser --> Reload[devpulse-context reload\nGET /users/me · /preferences\n/saved/ids · /history/ids]
    end

    subgraph Reset Password — route /reset-password
        AFR[AccountForm reset=true\ndevpulse-auth.tsx] -->|POST /auth/reset-password| ResetCtrl[AuthController\nPOST /auth/reset-password]
        ResetCtrl --> TokenCheck[Verify token hash\ncheck expiry]
        TokenCheck --> NewHash[BCrypt new password\nDELETE sessions\nDELETE token]
        NewHash --> DB
    end
```

---

## 2. For You — Personalized Feed (`/`)

**Route file:** `src/routes/index.tsx` → `<Dashboard />`
**Component:** `devpulse-dashboard.tsx` with `view="For You"`

```mermaid
flowchart TD
    Route[index.tsx\ncreatFileRoute /] --> Dash[Dashboard\nview = For You\ndevpulse-dashboard.tsx]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar\nnav links · followed topics · Settings link]
        Dash --> Topbar[Topbar\nSearch input · filter icons · account menu]
        Dash --> FeedList[Feed item list\nContentItem cards]
        Dash --> Pagination[Pagination controls\npage · total]
        Dash --> ArticleModal[Article detail modal\nopened on card click]
    end

    subgraph API calls — trigger: component mount + filter/page changes
        Dash -->|state.live + state.account present\nuseEffect deps: view · search · category · sort · source · importance · page · revision| FeedAPI[spring-api.ts\nGET /api/v1/feed?search=&sort=relevant&page=0&size=20]
        FeedAPI --> JwtFilter[JwtFilter\nvalidate cookie → set principal UUID]
        JwtFilter --> ContentCtrl[ContentController\nGET /feed]
        ContentCtrl --> ContentSvc[ContentService.feed\nparameterized SQL up to 1000 candidates]
        ContentSvc --> PrefSvc[PreferenceService.get\nSELECT preferences]
        PrefSvc --> DB[(PostgreSQL)]
        ContentSvc --> RelevanceSvc[RelevanceService.score\nper-item score vs preferences]
        RelevanceSvc --> ContentSvc
        ContentSvc -->|Page items · total| ContentCtrl
        ContentCtrl --> Dash
    end

    subgraph Article open — trigger: card click
        FeedList -->|springApi.detail id\nGET /api/v1/content/:id| DetailCtrl[ContentController\nGET /content/:id]
        DetailCtrl --> DB
        DetailCtrl --> ArticleModal
        ArticleModal -->|state.viewed id\nPOST /api/v1/content/:id/view| ViewCtrl[ContentController\nPOST /content/:id/view]
        ViewCtrl --> DB
    end

    subgraph Bookmark — trigger: bookmark icon click
        ArticleModal -->|state.save id\nPOST or DELETE /api/v1/content/:id/save| SaveCtrl[ContentController]
        SaveCtrl --> DB
        SaveCtrl -->|GET /api/v1/saved/ids| RefreshSaved[refresh saved IDs in context]
    end
```

---

## 3. Latest (`/latest`)

**Route file:** `src/routes/latest.tsx` → `<Dashboard view="Latest" />`
**Component:** `devpulse-dashboard.tsx` with `view="Latest"`

```mermaid
flowchart TD
    Route[latest.tsx\ncreateFileRoute /latest] --> Dash[Dashboard\nview = Latest]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar]
        Dash --> Topbar[Topbar — search · filters]
        Dash --> FeedList[Feed item list\nsorted newest first]
        Dash --> Pagination[Pagination]
    end

    subgraph API call — trigger: mount + filter changes
        Dash -->|GET /api/v1/feed?sort=latest&page=N&size=20| JwtFilter[JwtFilter]
        JwtFilter --> ContentCtrl[ContentController\nGET /feed]
        ContentCtrl --> ContentSvc[ContentService.feed\nsort = newest · no relevance scoring cutoff]
        ContentSvc --> DB[(PostgreSQL)]
        ContentSvc --> ContentCtrl
        ContentCtrl --> Dash
    end

    subgraph Article interactions — same as For You
        FeedList -->|GET /content/:id| DetailCtrl[ContentController]
        DetailCtrl --> DB
        FeedList -->|POST /content/:id/view| ViewCtrl[ContentController]
        ViewCtrl --> DB
    end
```

---

## 4. Releases (`/releases`)

**Route file:** `src/routes/releases.tsx` → `<Dashboard view="Releases" />`

```mermaid
flowchart TD
    Route[releases.tsx\ncreateFileRoute /releases] --> Dash[Dashboard\nview = Releases]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar]
        Dash --> Topbar[Topbar]
        Dash --> ReleaseList[Feed list\ncategory = Release items]
        Dash --> Pagination[Pagination]
    end

    subgraph API call — trigger: mount + filter changes
        Dash -->|GET /api/v1/feed?category=Release&sort=relevant&page=N| JwtFilter[JwtFilter]
        JwtFilter --> ContentCtrl[ContentController\nGET /feed]
        ContentCtrl --> ContentSvc[ContentService.feed\ncategory filter = Release]
        ContentSvc --> DB[(PostgreSQL\ntechnology_releases joined\nto content_items)]
        ContentSvc --> ContentCtrl
        ContentCtrl --> Dash
    end
```

---

## 5. Security (`/security`)

**Route file:** `src/routes/security.tsx` → `<Dashboard view="Security" />`

```mermaid
flowchart TD
    Route[security.tsx\ncreateFileRoute /security] --> Dash[Dashboard\nview = Security]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar]
        Dash --> Topbar[Topbar]
        Dash --> SecList[Feed list\ncategory = Security advisory items]
        Dash --> Pagination[Pagination]
    end

    subgraph API call — trigger: mount + filter changes
        Dash -->|GET /api/v1/feed?category=Security&sort=relevant| JwtFilter[JwtFilter]
        JwtFilter --> ContentCtrl[ContentController\nGET /feed]
        ContentCtrl --> ContentSvc[ContentService.feed\ncategory filter = Security]
        ContentSvc --> DB[(PostgreSQL\nOSV items in content_items)]
        ContentSvc --> ContentCtrl
        ContentCtrl --> Dash
    end
```

---

## 6. GitHub Projects (`/github`)

**Route file:** `src/routes/github.tsx` → `<Dashboard view="GitHub Projects" />`

```mermaid
flowchart TD
    Route[github.tsx\ncreateFileRoute /github] --> Dash[Dashboard\nview = GitHub Projects]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar]
        Dash --> Topbar[Topbar]
        Dash --> GHList[Feed list\ncategory = GitHub Project items\nstars · forks shown]
        Dash --> Pagination[Pagination]
    end

    subgraph API call — trigger: mount + filter changes
        Dash -->|GET /api/v1/feed?category=GitHub Project&sort=relevant| JwtFilter[JwtFilter]
        JwtFilter --> ContentCtrl[ContentController\nGET /feed]
        ContentCtrl --> ContentSvc[ContentService.feed\ncategory filter = GitHub Project]
        ContentSvc --> DB[(PostgreSQL\ngithub_repositories joined\nto content_items)]
        ContentSvc --> ContentCtrl
        ContentCtrl --> Dash
    end
```

---

## 7. Tutorials (`/tutorials`)

**Route file:** `src/routes/tutorials.tsx` → `<Dashboard view="Tutorials" />`

```mermaid
flowchart TD
    Route[tutorials.tsx\ncreateFileRoute /tutorials] --> Dash[Dashboard\nview = Tutorials]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar]
        Dash --> Topbar[Topbar]
        Dash --> TutList[Feed list\ncategory = Tutorial items]
        Dash --> Pagination[Pagination]
    end

    subgraph API call — trigger: mount + filter changes
        Dash -->|GET /api/v1/feed?category=Tutorial&sort=relevant| JwtFilter[JwtFilter]
        JwtFilter --> ContentCtrl[ContentController\nGET /feed]
        ContentCtrl --> ContentSvc[ContentService.feed\ncategory filter = Tutorial]
        ContentSvc --> DB[(PostgreSQL)]
        ContentSvc --> ContentCtrl
        ContentCtrl --> Dash
    end
```

---

## 8. Saved (`/saved`)

**Route file:** `src/routes/saved.tsx` → `<Dashboard view="Saved" />`

```mermaid
flowchart TD
    Route[saved.tsx\ncreateFileRoute /saved] --> Dash[Dashboard\nview = Saved]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar\nbookmark count badge in nav]
        Dash --> Topbar[Topbar]
        Dash --> SavedList[Feed list\nbookmarked items only]
        Dash --> Pagination[Pagination]
    end

    subgraph API call — trigger: mount + revision change
        Dash -->|GET /api/v1/saved?search=&sort=relevant&page=N| JwtFilter[JwtFilter]
        JwtFilter --> ContentCtrl[ContentController\nGET /saved]
        ContentCtrl --> ContentSvc[ContentService.feed saved=true\nSELECT items WHERE saved by user]
        ContentSvc --> DB[(PostgreSQL\nuser_saved_content)]
        ContentSvc --> ContentCtrl
        ContentCtrl --> Dash
    end

    subgraph Remove bookmark — trigger: bookmark icon click
        SavedList -->|state.save id\nDELETE /api/v1/content/:id/save| SaveCtrl[ContentController]
        SaveCtrl --> DB
        SaveCtrl -->|GET /api/v1/saved/ids| RefreshSaved[refresh context savedIds]
    end
```

---

## 9. History (`/history`)

**Route file:** `src/routes/history.tsx` → `<Dashboard view="Recently Viewed" />`

```mermaid
flowchart TD
    Route[history.tsx\ncreateFileRoute /history] --> Dash[Dashboard\nview = Recently Viewed]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar]
        Dash --> Topbar[Topbar]
        Dash --> HistList[Feed list\nrecently viewed items sorted by viewed_at]
        Dash --> Pagination[Pagination]
    end

    subgraph API call — trigger: mount + revision change
        Dash -->|GET /api/v1/history?page=N| JwtFilter[JwtFilter]
        JwtFilter --> ContentCtrl[ContentController\nGET /history]
        ContentCtrl --> ContentSvc[ContentService.feed history=true\nSELECT items WHERE viewed by user]
        ContentSvc --> DB[(PostgreSQL\nuser_read_history)]
        ContentSvc --> ContentCtrl
        ContentCtrl --> Dash
    end
```

---

## 10. Weekly Digest (`/digest`)

**Route file:** `src/routes/digest.tsx` → `<Dashboard view="Weekly Digest" />`

```mermaid
flowchart TD
    Route[digest.tsx\ncreateFileRoute /digest] --> Dash[Dashboard\nview = Weekly Digest]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar]
        Dash --> DigestHeader[Digest header\nweek start date · mark-read button]
        Dash --> DigestList[Up to 30 ranked items\nsnapshot from previous 7 days]
    end

    subgraph API call — trigger: mount
        Dash -->|GET /api/v1/digests/weekly| JwtFilter[JwtFilter]
        JwtFilter --> DigestCtrl[DigestController\nGET /digests/weekly]
        DigestCtrl --> DigestSvc[DigestService.weekly\nSELECT weekly_digests WHERE user_id + week_start]

        DigestSvc --> AlreadyExists{Digest exists\nfor this week?}
        AlreadyExists -- Yes --> ReturnExisting[Return existing digest + items]
        AlreadyExists -- No --> CreateNew[INSERT weekly_digests]
        CreateNew --> FeedCall[ContentService.feed\nlast 7 days · up to 30 items · sort=relevant]
        FeedCall --> DB[(PostgreSQL)]
        FeedCall --> Snapshot[INSERT digest_items]
        Snapshot --> ReturnExisting
        ReturnExisting --> DigestCtrl
        DigestCtrl --> Dash
    end

    subgraph Mark read — trigger: mark-read button click
        DigestHeader -->|POST /api/v1/digests/:id/read| DigestCtrl2[DigestController\nPOST /digests/:id/read]
        DigestCtrl2 --> DB
    end
```

---

## 11. My Technologies (`/technologies`)

**Route file:** `src/routes/technologies.tsx` → `<Dashboard view="My Technologies" />`

```mermaid
flowchart TD
    Route[technologies.tsx\ncreateFileRoute /technologies] --> Dash[Dashboard\nview = My Technologies]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar]
        Dash --> TechPanel[Technology Panel\ncategory groups · checkboxes · priority toggles]
        Dash --> DiscoveryMode[Discovery mode selector\nstrict · related · explore]
        Dash --> Keywords[Keyword input]
        Dash --> ExperienceSelect[Experience level selector]
    end

    subgraph On technology toggle — trigger: checkbox click
        TechPanel -->|state.updatePreferences\nPUT /api/v1/preferences| CSRF2[GET /api/v1/auth/csrf]
        CSRF2 -->|PUT /api/v1/preferences body: full preferences object| PrefCtrl[PreferenceController\nPUT /preferences]
        PrefCtrl --> PrefSvc[PreferenceService.put\nUPDATE user_settings\nREPLACE user_technology_preferences\nREPLACE user_keywords]
        PrefSvc --> DB[(PostgreSQL)]
        PrefSvc --> PrefCtrl
        PrefCtrl -->|revision++ → Dashboard refetches feed| Dash
    end

    subgraph On load — reads current preferences from context
        Dash --> CTX[devpulse-context\nalready loaded on shell mount]
    end
```

---

## 12. Settings (`/settings`)

**Route file:** `src/routes/settings.tsx` → `<Dashboard view="Settings" />`

```mermaid
flowchart TD
    Route[settings.tsx\ncreateFileRoute /settings] --> Dash[Dashboard\nview = Settings]

    subgraph Components rendered on this page
        Dash --> Sidebar[Sidebar]
        Dash --> AccountPanel[Account info\nemail · roles]
        Dash --> TechPanel[Technology panel — same as /technologies]
        Dash --> DiscoveryMode[Discovery mode selector]
        Dash --> LogoutBtn[Logout button]
    end

    subgraph Logout — trigger: logout button click
        LogoutBtn -->|state.logout\nPOST /api/v1/auth/logout| CSRF3[GET /api/v1/auth/csrf]
        CSRF3 -->|POST /api/v1/auth/logout\nX-XSRF-TOKEN| AuthCtrl[AuthController\nPOST /auth/logout]
        AuthCtrl --> AuthSvc[AuthService\nDELETE auth_sessions]
        AuthSvc --> DB[(PostgreSQL)]
        AuthCtrl -->|Set-Cookie devpulse_session= Max-Age=0| ClearCookie[Cookie cleared]
        ClearCookie --> ClearContext[Context: account=null\nsaved=[] · history=[] · preferences=default]
    end

    subgraph Preference changes — same flow as /technologies
        TechPanel -->|PUT /api/v1/preferences| PrefCtrl[PreferenceController]
        PrefCtrl --> DB
    end
```

---

## 13. Ask the Code Flow (`/ask`)

**Route file:** `src/routes/ask.tsx`
**No shared Dashboard.** Standalone page with its own layout.

```mermaid
flowchart TD
    Route[ask.tsx\ncreateFileRoute /ask] --> AskPage[AskPage component\nask.tsx]

    subgraph Components rendered on this page
        AskPage --> Header[Header\nback link · GitBranch icon · title]
        AskPage --> SuggestionChips[Suggestion chips\n4 preset questions\nshown when messages = 0]
        AskPage --> MessageList[Message list\nuser bubbles right · AI text left]
        AskPage --> InputForm[Sticky input form\ntextarea · Send / Stop button]
    end

    subgraph Send message — trigger: form submit or chip click
        InputForm -->|useChat DefaultChatTransport\nPOST /api/code-flow-chat\nbody: messages array| EdgeWorker[routes/api/code-flow-chat.ts\nTanStack server route — runs on edge]
        EdgeWorker --> ServerFn[code-flow.server.ts\ninject CODE_FLOW.md + INTEGRATION.md\nas system context]
        ServerFn -->|streamText\nmodel: openai/gpt-4o-mini\nAuthorization: LOVABLE_API_KEY server-side only| LovableGW[Lovable AI Gateway\nai.gateway.lovable.dev]
        LovableGW -->|token stream| ServerFn
        ServerFn -->|UI message stream| AskPage
    end

    subgraph Stop streaming — trigger: Stop button click
        InputForm -->|useChat.stop| StopStream[Abort stream]
    end

    note1[LOVABLE_API_KEY never reaches\nthe browser bundle]
    ServerFn -.-> note1
```

---

## 14. AI Chat (`/chat`)

**Route file:** `src/routes/chat.tsx`
**No shared Dashboard.** Standalone page with its own layout.

```mermaid
flowchart TD
    Route[chat.tsx\ncreateFileRoute /chat] --> ChatPage[ChatPage component\nchat.tsx]

    subgraph Components rendered on this page
        ChatPage --> Header[Header\nback link · Bot icon · title · Ollama label]
        ChatPage --> SuggestionChips[Suggestion chips\n4 preset questions]
        ChatPage --> MessageList[Message list\nuser bubbles right\nassistant text streams in left]
        ChatPage --> InputForm[Sticky form\ntextarea · Send button]
    end

    subgraph Send message — trigger: form submit or chip click
        InputForm -->|fetch POST apiOrigin/api/v1/chat\ncredentials: include\nbody: message + history array| JwtFilter[JwtFilter\nvalidate devpulse_session cookie]
        JwtFilter --> ChatCtrl[ChatController\nPOST /api/v1/chat]
        ChatCtrl --> SpringAI[Spring AI ChatClient.stream\nsystem prompt + history + message]
        SpringAI --> Ollama[Ollama LLM\nllama3.2:3b local]
        Ollama -->|token chunks| SpringAI
        SpringAI -->|SSE data: token| ChatCtrl
        ChatCtrl -->|SSE stream| ChatPage
    end

    subgraph Token rendering — trigger: SSE data event
        ChatPage -->|decoder reads lines\nappends token to assistant message| MessageList
    end

    note2[Direct fetch to Spring Boot\nNo edge proxy needed here\napiOrigin = VITE_API_BASE_URL]
    ChatPage -.-> note2
```

---

## 15. Content Ingestion (backend scheduled job)

No React page. Runs in Spring Boot on a schedule or via admin trigger.

```mermaid
flowchart TD
    Trigger([Spring @Scheduled every hour\nor POST /api/v1/admin/sync]) --> Guard{AtomicBoolean busy?}
    Guard -- Yes --> Skip([Return 409 / skip])
    Guard -- No --> SetBusy[Set busy = true\nSELECT enabled content_sources]

    SetBusy --> ForEach[For each source]
    ForEach --> HistRow[INSERT source_sync_history status=RUNNING]
    HistRow --> ExtClient[ExternalClient.fetch\ntimeout · redirect limit · size cap\nprivate-IP rejection]

    ExtClient --> Adapter{Source type}
    Adapter -- RSS/Atom --> Rome[Rome SyndFeedInput → Raw records]
    Adapter -- DEV.to --> DevTo[JSON articles → Raw records]
    Adapter -- Hacker News --> HN[Algolia top stories → Raw records]
    Adapter -- GitHub Search --> GHSearch[Repo JSON → Raw records]
    Adapter -- GitHub Releases --> GHRel[Release JSON → Raw records\nGITHUB_TOKEN added to request]
    Adapter -- OSV --> OSV[OSV API → Raw records]

    Rome & DevTo & HN & GHSearch & GHRel & OSV --> Norm[ContentNormalizer\nstrip markup · canonicalize URL\ncompute fingerprint · match technology names]

    Norm --> Dedup{Fingerprint or\nURL exists?}
    Dedup -- Yes --> SkipItem([Skip duplicate])
    Dedup -- No --> InsertItem[INSERT content_items\nINSERT content_technology_tags]
    InsertItem --> Category{Category?}
    Category -- GitHub Project --> InsertGH[INSERT github_repositories]
    Category -- Release --> InsertRel[INSERT technology_releases]
    Category -- Other --> Done([Done for item])
    InsertGH & InsertRel --> Done

    Done --> MoreItems{More items?}
    MoreItems -- Yes --> Norm
    MoreItems -- No --> UpdateHist[UPDATE source_sync_history\nstatus = SUCCESS or FAILED\nfetched · inserted counts]
    UpdateHist --> ForEach
    ForEach -- All done --> ClearBusy[Set busy = false]
```

---

## 16. Full Request Lifecycle (every authenticated API call)

```mermaid
sequenceDiagram
    participant B as Browser
    participant SA as spring-api.ts
    participant Spring as Spring Boot

    B->>SA: call api() helper

    alt Mutating request (POST / PUT / DELETE)
        SA->>Spring: GET /api/v1/auth/csrf
        Spring-->>SA: { token }
    end

    SA->>Spring: HTTP request\nCookie: devpulse_session\nX-XSRF-TOKEN: (if mutation)

    Spring->>Spring: CORS filter — check Origin
    Spring->>Spring: CSRF filter — validate X-XSRF-TOKEN (mutations only)
    Spring->>Spring: JwtFilter — read cookie\nverify signature + expiry\nSELECT auth_sessions in DB
    Spring->>Spring: Set SecurityContext principal = user UUID

    Spring->>Spring: Authorization rules\n/admin/** needs ADMIN role\nall other /api/v1/** need authenticated

    Spring->>Spring: @RestController method runs
    Spring->>Spring: @Service applies business rules
    Spring->>Spring: JdbcTemplate / JPA reads PostgreSQL

    Spring-->>SA: JSON response or 204
    SA-->>B: typed result or ApiFailure
```

---

## 17. Preference → Feed Refresh Chain

Shows exactly what triggers a feed reload when a user changes a technology preference.

```mermaid
sequenceDiagram
    participant U as User
    participant TechPanel as TechPanel (dashboard)
    participant Ctx as DevPulseProvider (context)
    participant SA as spring-api.ts
    participant PrefCtrl as PreferenceController
    participant ContentCtrl as ContentController
    participant DB as PostgreSQL

    U->>TechPanel: Toggle technology checkbox
    TechPanel->>Ctx: updatePreferences(newPrefs)
    Ctx->>Ctx: setPreferences optimistically (immediate UI)
    Ctx->>SA: api PUT /preferences body: newPrefs
    SA->>PrefCtrl: GET /auth/csrf then PUT /api/v1/preferences
    PrefCtrl->>DB: UPDATE user_settings\nREPLACE user_technology_preferences\nREPLACE user_keywords
    DB-->>PrefCtrl: ok
    PrefCtrl-->>Ctx: 200 saved preferences

    Ctx->>Ctx: revision++
    Note over Ctx: revision change triggers Dashboard useEffect

    Ctx->>ContentCtrl: GET /api/v1/feed?sort=relevant (new request)
    ContentCtrl->>DB: parameterized SQL with updated preferences
    DB-->>ContentCtrl: candidate rows
    ContentCtrl->>ContentCtrl: RelevanceService re-scores with new preferences
    ContentCtrl-->>TechPanel: updated Page{items, total}
    TechPanel->>U: Feed reflects new technology selection
```

---

_All route files live in `src/routes/`. All components live in `src/components/`. Backend controllers, services, and filters live in `backend/src/main/java/com/devpulse/`._

_See [design.md](design.md) for architecture decisions, [security.md](security.md) for the full security model, and [INTEGRATION.md](INTEGRATION.md) for running both tiers together._

## AI article analysis

`ArticleAnalysis` (`src/components/article-analysis.tsx`) is UI-only and runs only in live mode. Opening an article calls `GET /api/v1/content/{id}/analysis` (`springApi.getArticleAnalysis` -> `ContentController` -> `ArticleAnalysisService.find`) to load the reader's saved analysis from PostgreSQL (`article_analyses`, keyed by `(user_id, content_id)`), returning `204 No Content` when none exists yet. Saved analyses display by default alongside a **Regenerate** button. Clicking **Analyse with AI** calls `POST /api/v1/content/{id}/analysis` (reuses any saved row if present; otherwise generates via the backend's shared Ollama-backed `ChatClient` in `ChatClientConfig` and inserts with `ON CONFLICT DO NOTHING`); clicking **Regenerate** calls `POST /api/v1/content/{id}/analysis?regenerate=true` to generate a fresh result and overwrite the saved row atomically after validation. Failed regeneration leaves the saved row intact. With no Spring API configured, it displays `"AI analysis requires a live backend."`.
