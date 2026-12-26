# DevPulse — Security Document

> Threat model, authentication design, security controls, and SDLC security process for the DevPulse application.

---

## Threat Model

### Assets

| Asset                            | Sensitivity | Location                                    |
| -------------------------------- | ----------- | ------------------------------------------- |
| User credentials (password hash) | High        | PostgreSQL `users` table                    |
| JWT signing key                  | Critical    | Server environment variable `JWT_SECRET`    |
| `LOVABLE_API_KEY`                | High        | Server environment variable — never browser |
| GitHub API token                 | Medium      | Server environment variable `GITHUB_TOKEN`  |
| SMTP credentials                 | Medium      | Server environment variable                 |
| Session records                  | High        | PostgreSQL `auth_sessions` table            |
| User content preferences         | Low         | PostgreSQL `user_technology_preferences`    |
| Feed content                     | Public      | PostgreSQL `content_items`                  |

### Threat Actors

| Actor                    | Capability                  | Primary Risk                                                 |
| ------------------------ | --------------------------- | ------------------------------------------------------------ |
| Unauthenticated attacker | Public network access       | Credential brute-force, injection                            |
| Authenticated user       | Valid session cookie        | Horizontal privilege escalation (access another user's data) |
| XSS payload              | Runs in victim's browser    | Session hijack via cookie read                               |
| Supply-chain / SSRF      | Crafted source URL          | Private IP access from backend                               |
| Admin impersonator       | Knows or guesses admin path | Unauthorized source management                               |

---

## Authentication Design

### JWT + HttpOnly Cookie

The JWT travels only as an `HttpOnly` cookie named `devpulse_session`. Browser JavaScript cannot read it. This eliminates XSS-based token theft.

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Spring Boot API
    participant DB as PostgreSQL

    B->>API: GET /api/v1/auth/csrf
    API-->>B: { token } + XSRF-TOKEN cookie

    B->>API: POST /auth/login {email, password}\nX-XSRF-TOKEN: <token>
    API->>DB: SELECT user WHERE email = ?
    DB-->>API: user row
    API->>API: BCrypt.matches(password, hash)
    API->>DB: INSERT auth_sessions (id, user_id, expires_at)
    API-->>B: Set-Cookie: devpulse_session=<JWT> HttpOnly SameSite=Strict

    Note over B: Cookie stored by browser — JS never reads it

    B->>API: GET /api/v1/feed  [cookie auto-sent]
    API->>API: JwtFilter: verify signature + expiry
    API->>DB: SELECT auth_sessions WHERE id=? AND expires_at > now()
    DB-->>API: 1 row (valid session)
    API-->>B: JSON feed

    B->>API: POST /auth/logout  X-XSRF-TOKEN: <token>
    API->>DB: DELETE auth_sessions WHERE id=?
    API-->>B: Set-Cookie: devpulse_session=  Max-Age=0
```

### CSRF Protection

Mutable requests (POST, PUT, DELETE) require a valid `X-XSRF-TOKEN` header that matches the `XSRF-TOKEN` cookie value. The token is fetched from `/auth/csrf` before any mutation.

```mermaid
sequenceDiagram
    participant B as Browser
    participant API as Spring Boot API

    B->>API: GET /api/v1/auth/csrf
    API-->>B: { token: "abc123" } + cookie XSRF-TOKEN=abc123

    B->>API: POST /auth/login\nX-XSRF-TOKEN: abc123\nCookie: XSRF-TOKEN=abc123
    API->>API: Compare header value == cookie value
    alt Match
        API-->>B: 200 OK
    else No match
        API-->>B: 403 Forbidden
    end
```

### Security Filter Chain

```mermaid
flowchart LR
    REQ([Incoming Request]) --> CORS[CORS Filter\ncheck Origin against allowed-origins]
    CORS --> CSRF{Unsafe method?\nPOST · PUT · DELETE}
    CSRF -- Yes --> CSRFV[Validate X-XSRF-TOKEN header\nagainst XSRF-TOKEN cookie]
    CSRF -- No GET --> JWT
    CSRFV -- Invalid --> R403([403 Forbidden])
    CSRFV -- Valid --> JWT[JwtFilter\nRead devpulse_session cookie]
    JWT --> JWTV{Token present?}
    JWTV -- No --> AUTHZ
    JWTV -- Yes --> JWTCHECK[Validate signature\nCheck expiry\nLook up auth_sessions in DB\nLoad user UUID + roles]
    JWTCHECK -- Invalid or expired --> AUTHZ
    JWTCHECK -- Valid --> SEC[Set SecurityContext principal]
    SEC --> AUTHZ[Authorization rules]
    AUTHZ --> PUB{"/auth/**" or /health?}
    PUB -- Yes --> CTRL([Controller])
    PUB -- No --> ADMIN{"/admin/**"?}
    ADMIN -- Yes --> ROLECHECK{Has ADMIN role?}
    ROLECHECK -- No --> R403B([403 Forbidden])
    ROLECHECK -- Yes --> CTRL
    ADMIN -- No --> AUTHENTICATED{Authenticated?}
    AUTHENTICATED -- No --> R401([401 Unauthorized])
    AUTHENTICATED -- Yes --> CTRL
```

---

## Security Controls

### Transport Security

- All frontend-to-backend communication uses HTTPS with `credentials: include`.
- CORS allows only the explicitly configured `app.allowed-origins` list; no wildcard origins.
- SMTP uses STARTTLS.

### Password Storage

Passwords are hashed with BCrypt before storage. The raw password is never logged or persisted.

### Session Revocation

Sessions are stored in `auth_sessions` with an `expires_at` column. Logout deletes the row. The JWT signature alone is not sufficient — the session record must also exist and be non-expired.

```mermaid
flowchart LR
    Login([Login]) --> Issue[Issue JWT\nINSERT auth_sessions]
    Issue --> Active[Active session]
    Active --> Logout[Logout\nDELETE auth_sessions]
    Active --> Expire[expires_at passes]
    Logout --> Revoked([Revoked])
    Expire --> Revoked
    Revoked --> Reject[JwtFilter rejects\nrequest → 401]
```

### Rate Limiting

`RateLimitService` checks the remote IP address before login processing. Excessive attempts return `429 Too Many Requests`.

### SSRF Prevention

`ExternalClient` rejects requests that resolve to private IP ranges (RFC 1918: 10.x, 172.16–31.x, 192.168.x; loopback; link-local). Content source URLs added by an admin are validated before the first fetch.

```mermaid
flowchart TD
    URL([Content source URL]) --> Resolve[DNS resolve to IP]
    Resolve --> Check{Private IP range?}
    Check -- Yes --> Reject([Reject — SSRF guard])
    Check -- No --> Fetch[HTTP fetch with\ntimeout + redirect limit + size cap]
    Fetch --> Ingest[Ingest content]
```

### Authorization Boundaries

| Endpoint group           | Required condition                      |
| ------------------------ | --------------------------------------- |
| `/auth/**`               | None                                    |
| `/api/v1/**` (non-admin) | Valid JWT cookie + live session record  |
| `/api/v1/admin/**`       | Valid JWT + live session + `ADMIN` role |

User data queries are parameterized on `userId` extracted from the validated JWT principal. A user cannot query another user's saved items, history, preferences, or digest by guessing their UUID — the backend enforces ownership at the SQL level.

### Secret Management

| Secret            | Storage rule                                         |
| ----------------- | ---------------------------------------------------- |
| `JWT_SECRET`      | Server environment variable only                     |
| `LOVABLE_API_KEY` | Server environment variable, never in browser bundle |
| `GITHUB_TOKEN`    | Server environment variable                          |
| DB credentials    | Server environment variable                          |
| SMTP credentials  | Server environment variable                          |

No secret value is committed to the repository. The `.env.example` file documents variable names with placeholder values.

### Input Validation

- All SQL queries use parameterized statements (`JdbcTemplate` with `?` placeholders and `PreparedStatement`). String interpolation into SQL is not used.
- Content descriptions are stripped of markup by `ContentNormalizer` before storage.
- Feed filter parameters (category, source, sort) are validated against allowed enum values before the SQL is constructed.

---

## SDLC — Security Process

### Security in the Development Lifecycle

```mermaid
flowchart LR
    REQ[Requirements\nThreat model, data classification] --> DESIGN[Design\nADRs, least privilege, no secrets in code]
    DESIGN --> IMPL[Implementation\nParameterized SQL, BCrypt, HttpOnly cookies]
    IMPL --> TEST[Testing\nAuth flow tests, ownership isolation, JWT rejection]
    TEST --> REVIEW[Review\nCSRF, CORS, role checks, SSRF guard]
    REVIEW --> DEPLOY[Deploy\nSecrets in env, HTTPS, Flyway migrations]
    DEPLOY --> MONITOR[Monitor\nSync history, session table, rate limit logs]
    MONITOR --> REQ
```

### Vulnerability Response Flow

```mermaid
flowchart TD
    Discover([Vulnerability discovered]) --> Classify{Severity}
    Classify -- Critical --> Hotfix[Hotfix branch\nImmediate patch + deploy]
    Classify -- High --> Sprint[Address in next sprint]
    Classify -- Medium/Low --> Backlog[Add to security backlog]
    Hotfix --> Revoke[Revoke affected sessions\nif credential exposure]
    Revoke --> Notify[Notify affected users]
    Notify --> Postmortem[Write postmortem]
    Sprint & Backlog --> Fix[Fix + test]
    Fix --> Merge[Merge to main]
    Merge --> Deploy([Deploy])
```

### Security Test Coverage

```mermaid
mindmap
  root((Security Tests))
    Authentication
      JWT rejection on invalid signature
      JWT rejection on expired token
      Session revocation on logout
      Rate limit on login endpoint
    Authorization
      ADMIN role required for /admin routes
      User A cannot read User B data
      401 on missing cookie
      403 on CSRF mismatch
    Input Handling
      Parameterized SQL verified
      Markup stripped from descriptions
      Filter enum validation
    SSRF
      Private IP rejection in ExternalClient
      Redirect limit enforced
      Timeout enforced
```

---

## Known Limitations and Open Items

| Item                                   | Status          | Notes                                                                 |
| -------------------------------------- | --------------- | --------------------------------------------------------------------- |
| Token rotation on sensitive operations | Not implemented | Consider re-issuing JWT on password change                            |
| Account lockout after N failed logins  | Partial         | Rate limiter by IP; no per-account lockout yet                        |
| Security header hardening (CSP, HSTS)  | Not configured  | Add at reverse-proxy layer in production                              |
| Audit log                              | Not implemented | `source_sync_history` covers ingestion; auth events are not persisted |
| Dependency vulnerability scanning      | Manual          | Add OSV or Dependabot to CI pipeline                                  |

---

## Related Documents

- [Product document](product.md) — feature goals and roadmap
- [Design document](design.md) — architecture and component breakdown
- [SDLC Diagrams](SDLC_DIAGRAMS.md) — full diagram set including auth sequences
- [Code Flow guide](CODE_FLOW.md) — file-by-file reading guide
- [README](../README.md) — project overview
