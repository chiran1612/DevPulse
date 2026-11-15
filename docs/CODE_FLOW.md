# Understanding DevPulse’s code

This guide is a reading order for the comments in the source. The frontend is React with TanStack Start; the independent backend is Java 21 with Spring Boot MVC. They communicate over HTTP, not by importing each other's code.

## 1. The big picture

```text
Browser opens a page
  -> src/router.tsx chooses a leaf in src/routes/
  -> __root.tsx supplies the shared DevPulseProvider
  -> Dashboard reads account/preferences/search/bookmark state
  -> spring-api.ts sends an HTTP request to the configured Java origin
  -> Spring Security checks CSRF, cookie authentication, and authorization
  -> a @RestController accepts parameters and validated request DTOs
  -> a service applies rules and reads/writes PostgreSQL
  -> a response DTO is serialized to JSON
  -> React updates the visible state
```

**Start reading:** `src/lib/spring-api.ts`, `src/components/devpulse-context.tsx`, `backend/src/main/java/com/devpulse/SecurityConfig.java`, then the controller and service for the feature you want to understand.

## 2. Frontend startup and navigation

- `src/router.tsx` creates the router and its own QueryClient. The generated route tree connects URLs to files; do not edit that generated file.
- `src/routes/__root.tsx` renders the document shell, common error pages, and shared providers. `<Outlet />` is where the selected page appears. Keeping `DevPulseProvider` outside the outlet preserves its state while browsing pages.
- The small leaf files such as `saved.tsx` and `digest.tsx` set their own page metadata and pass a `view` into the shared `Dashboard`.
- `src/components/devpulse-context.tsx` owns preferences, the signed-in account, saved IDs, history IDs, and search. Local modal/filter/page state belongs to `Dashboard`.
- With no `VITE_API_BASE_URL`, the provider allows an explicitly labeled in-memory preview. With a configured origin it loads the real account. A failed live request is an error, never a reason to show sample news.

## 3. Registration, login, and request security

1. `AccountForm` prevents normal HTML form navigation and calls `authenticate` in the provider.
2. `spring-api.ts` fetches `/api/v1/auth/csrf` before a mutation, then sends JSON with `X-XSRF-TOKEN` and `credentials: 'include'`. The browser handles cookies; JavaScript never reads the HttpOnly session cookie.
3. `SecurityConfig` configures CORS, CSRF, and access rules. Public auth endpoints still require CSRF for unsafe methods. Ordinary API requests require authentication; administration requires the `ADMIN` role.
4. `AuthController` validates input and checks the per-IP rate limiter. `AuthService` normalizes email, hashes passwords with BCrypt, and creates a user with only the `USER` role and default settings.
5. `JwtService.issue` creates a database session and signs a one-hour JWT referring to that session. `AuthController` puts it in the HttpOnly `devpulse_session` cookie.
6. On subsequent requests, `JwtFilter` validates the signature, issuer, expiration, and session record, loads roles, and sets the Spring authentication principal to the user UUID.
7. The provider reloads `/users/me`, preferences, saved IDs, and history IDs; the authenticated dashboard can now load content.

Logout deletes the database session and expires the cookie. Even an old copy of the signed JWT then fails authentication. Password reset stores only a hash of a random, single-use, 20-minute token; a successful reset changes the password hash and revokes every session. Email delivery must be configured and enabled separately.

## 4. Preferences and the personalized feed

1. `TechnologyPanel` calls provider helpers when technologies, priorities, experience, discovery mode, or keywords change.
2. The provider updates visible preferences immediately and queues PUT requests in order. A rejected write reports the error and reloads the server's saved state.
3. `PreferenceController` reads the user UUID from Spring's authenticated principal, not from a client-supplied user ID.
4. `PreferenceService.put` transactionally updates settings and replaces technology/keyword associations. Priority technologies must be selected technologies.
5. A successful change increments `revision`, causing `Dashboard` to fetch again.
6. `ContentController` translates feed/search/saved/history/release/security paths and parameters into one `ContentService.feed` call.
7. `ContentService` applies parameterized SQL filters first, reads at most 1,000 recent candidates, maps tags and source metadata, then calls `RelevanceService` for each candidate.
8. Strict mode excludes nonmatches unless a keyword matches. Related mode also allows connected technologies. Explore mode permits unrelated items. A score of `-1` means excluded. Selected topics, priorities, keywords, importance, related topics, and freshness contribute to ranking.
9. Saved/history views retain previously chosen items even if current relevance excludes them. Sorting and pagination happen after scoring. `total` counts eligible items in the bounded candidate window, not the whole database.
10. `Dashboard` replaces displayed items with the real response. Its effect cleanup ignores late responses from an older request when filters or the page change.

## 5. Article details, saved items, and history

- Opening an article fetches `/content/{id}` and then posts `/content/{id}/view`; a direct external source link does not use that modal flow.
- Saving posts to `/content/{id}/save`; unsaving deletes the same resource. The frontend then reads back `/saved/ids` rather than assuming a write succeeded.
- `ContentService` verifies content exists before saving or recording a view. Bookmark and history queries include the authenticated user ID.
- Unique association keys and `ON CONFLICT` make repeated saves safe. Reopening a viewed article updates its `viewed_at` timestamp instead of adding a duplicate row.

## 6. Getting real content from outside sources

```text
Scheduled job or administrator sync request
  -> IngestionService.sync selects enabled sources and prevents overlap in this process
  -> syncSource creates a RUNNING history row
  -> ExternalClient fetches the remote HTTPS data
  -> fetch converts each source format into a Raw record
  -> persist normalizes and inserts one item in its own transaction
  -> content tags and optional repository/release metadata are inserted
  -> the history row becomes SUCCESS or FAILED
```

`ExternalClient` limits redirects, timeouts, and response size, rejects local/private resolved addresses, and retries selected timeout/server failures. GitHub credentials are added only to GitHub API requests. Rate-limit responses are reported as failures rather than silently treated as success.

`IngestionService.fetch` has separate adapters for RSS/Atom, DEV.to, Hacker News, GitHub search, GitHub releases, and OSV. OSV currently queries the configured Spring Security Maven package, not arbitrary projects' dependencies. GitHub metrics are source snapshots, not continuously refreshed counters.

`ContentNormalizer` removes markup, normalizes URLs and fingerprints, and matches whole technology names. This avoids matching Java inside JavaScript. Canonical URL and fingerprint uniqueness prevent duplicate inserts. Items without genuine publication/update dates are skipped; the importer does not invent dates or content when sources fail. The overlap guard and rate limiter are process-local, not distributed locks/limits.

## 7. Weekly digest

`DigestController` calls `DigestService.weekly`. The service uses Monday in UTC as the week key and creates a persisted reading list from up to 30 relevant items from the previous seven days. Once created, that week's list is reused; it is not AI-written prose. A Monday scheduler also creates lists for users. Marking read checks both the digest ID and owner UUID. This code does not automatically email the digest.

## 8. Storage, errors, and configuration

- `UserEntity`/`ContentEntity` map stored rows for JPA. Their repositories provide basic CRUD operations. Public responses use DTOs/maps rather than serializing password-bearing entities.
- Association-heavy reads and writes use parameterized `JdbcTemplate` queries. `@Transactional` keeps related changes atomic.
- Flyway migrations in `backend/src/main/resources/db/migration/` are versioned database history. Read them to understand table relations, but do not modify already applied migrations merely to add comments: Flyway checks their checksums.
- `ApiError` converts service/validation exceptions to HTTP responses. Security-filter failures are handled by `SecurityConfig` before controllers run.
- `application.yml` reads environment settings. Database passwords, JWT signing secrets, GitHub tokens, and SMTP credentials belong in deployment secrets, not frontend code.
- `backend/pom.xml` declares Java dependencies. `backend/README.md` contains setup and deployment commands; `docs/INTEGRATION.md` explains the separate API connection.

## 9. What the tests demonstrate

- `src/test/devpulse.test.ts` exercises sample filtering/bookmark helpers.
- `src/test/spring-api.test.ts` exercises the browser API contract with mocked fetch responses.
- `src/test/app-routing.test.tsx` checks the home URL matches a page.
- `RulesTest.java` checks ranking, normalization, JWT rejection, and pagination without a running database.
- `IngestionFailureTest.java` proves an unavailable source records failure without invented content.
- `BackendIntegrationTest.java` needs PostgreSQL, and its external-source test needs network access. It exercises authentication, roles, logout revocation, persistence, deduplication, and owner isolation.

Shared UI primitives under `src/components/ui/` and platform error-reporting helpers are infrastructure, not DevPulse business rules. The detailed feature comments live in the application-owned files above.
