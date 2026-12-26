# DevPulse — Product Document

> Personal developer intelligence hub: aggregates tech news, security advisories, GitHub releases, and community content into a ranked, personalized feed.

---

## Vision

Developers waste time switching between RSS readers, Hacker News, GitHub notifications, and security mailing lists. DevPulse pulls all of that into one ranked feed, filtered to the technologies a developer actually uses, so they spend time reading rather than finding.

---

## Users

| Persona           | Goal                                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------- |
| **Developer**     | Browse ranked tech news, save items, read weekly digests, chat with an AI grounded in the codebase |
| **Administrator** | Manage content sources, trigger ingestion, monitor sync status                                     |

---

## Core Features

### Personalized Feed

Users select technology preferences (e.g. React, Java, PostgreSQL) and a discovery mode. The backend scores every candidate item against those preferences and returns a ranked page. Items with no relevance are excluded unless the user is in _explore_ mode.

### Content Sources

The ingestion pipeline fetches from six source types on a scheduled basis:

| Source           | Type                  |
| ---------------- | --------------------- |
| RSS / Atom feeds | Blogs, vendor news    |
| DEV.to           | Community articles    |
| Hacker News      | Top stories           |
| GitHub Search    | Trending repositories |
| GitHub Releases  | Version announcements |
| OSV              | Security advisories   |

### Saved Items & Read History

Users can bookmark any item. The backend tracks read history independently, so the saved list stays clean.

### Weekly Digest

Every Monday UTC the backend generates a snapshot of up to 30 relevant items from the previous seven days. Subsequent requests for the same week return the same snapshot — no drift.

### AI — Ask the Code Flow (`/ask`)

An AI assistant grounded in `docs/CODE_FLOW.md` and `docs/INTEGRATION.md`. The `LOVABLE_API_KEY` stays on the server; the browser never sees it.

### AI Chat (`/chat`)

A streaming chat interface backed by a locally hosted Ollama LLM. The edge worker forwards the JWT cookie to Spring Boot; Spring Boot streams tokens back as SSE.

---

## SDLC — Product Lifecycle Diagrams

### User Journey

```mermaid
journey
    title Developer's Typical Session
    section Onboarding
      Register account: 5: Developer
      Select technology preferences: 5: Developer
      Choose discovery mode: 4: Developer
    section Daily Use
      Open personalized feed: 5: Developer
      Read ranked articles: 5: Developer
      Save interesting items: 4: Developer
      Browse security advisories: 4: Developer
    section Weekly
      Read weekly digest: 5: Developer
      Review saved items: 4: Developer
    section AI Assistance
      Ask about codebase on /ask: 5: Developer
      Chat with Ollama on /chat: 4: Developer
```

### Feature Delivery Roadmap

```mermaid
gantt
    title DevPulse — Feature Delivery Timeline
    dateFormat  YYYY-MM-DD
    section Foundation
    Spring Boot backend + Flyway schema          :done, 2024-01-01, 2024-02-01
    Authentication (JWT + CSRF + BCrypt)         :done, 2024-01-15, 2024-02-15
    section Content
    Multi-source ingestion pipeline              :done, 2024-02-01, 2024-03-01
    Personalized feed ranking                    :done, 2024-02-15, 2024-03-15
    Bookmarks + read history                     :done, 2024-03-01, 2024-03-20
    Weekly digest                                :done, 2024-03-10, 2024-03-25
    section Frontend
    React dashboard + dark UI                    :done, 2024-02-01, 2024-03-01
    Live API integration (live-origin mode)      :done, 2024-03-01, 2024-04-01
    section AI
    /ask page (code-flow AI)                     :done, 2024-03-15, 2024-04-01
    /chat page (Ollama streaming)                :done, 2024-03-20, 2024-04-10
    section Ops
    Docker configuration                         :active, 2024-04-01, 2024-05-01
    Production Java hosting                      :active, 2024-04-15, 2024-06-01
    SMTP delivery verification                   :active, 2024-04-15, 2024-05-15
```

### Discovery Mode Decision Flow

```mermaid
flowchart TD
    User([User opens feed]) --> Pref{Preferences configured?}
    Pref -- No --> Explore[Explore mode — show broad content]
    Pref -- Yes --> Mode{Discovery mode}
    Mode -- strict --> Strict[Only matched technologies\nor keyword hits]
    Mode -- related --> Related[Matched + connected technologies]
    Mode -- explore --> Broad[All content, relevance-ranked]
    Strict & Related & Broad --> Score[RelevanceService scores each item]
    Score --> Filter{score = -1?}
    Filter -- Yes --> Exclude[Excluded from results]
    Filter -- No --> Include[Included, sorted by score / date / importance]
    Include --> Feed([Rendered feed page])
```

### Digest Generation State Machine

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Checking : Monday UTC trigger or manual GET
    Checking --> Returning : Digest already exists for this week
    Checking --> Generating : No digest for this week
    Generating --> Fetching : INSERT weekly_digests record
    Fetching --> Snapshotting : ContentService returns up to 30 items
    Snapshotting --> Returning : INSERT digest_items
    Returning --> [*] : JSON response delivered
```

---

## Success Metrics

| Metric                  | Target                              |
| ----------------------- | ----------------------------------- |
| Feed load time (p95)    | < 500 ms                            |
| Ingestion success rate  | > 95% of sources per run            |
| Digest generation       | Completes within 60 s for all users |
| AI response first token | < 2 s                               |

---

## Constraints

- The frontend is hosted on Lovable. The Java backend must be deployed separately on a Java-capable host.
- `LOVABLE_API_KEY` must never reach browser code.
- Secrets (DB password, JWT signing key, GitHub token) are managed via environment variables, not checked into the repository.
- Database schema changes go through Flyway migrations managed by Lovable; do not edit `supabase/migrations/` or `drizzle/` by hand.

---

## Related Documents

- [Design document](design.md) — architecture decisions and component breakdown
- [Security document](security.md) — threat model, authentication, and security controls
- [SDLC Diagrams](SDLC_DIAGRAMS.md) — full set of architecture and flow diagrams
- [Code Flow guide](CODE_FLOW.md) — file-by-file reading guide
- [API Integration guide](INTEGRATION.md) — running frontend and backend together
- [README](../README.md) — project overview and quick start
