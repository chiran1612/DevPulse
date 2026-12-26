# DevPulse architecture and connection

The independent Java service is in `backend/`. See `backend/README.md` for Windows setup, Docker, testing, endpoints, security and known limitations.

React uses the browser-safe client `src/lib/spring-api.ts`. Set the non-secret `VITE_API_BASE_URL` to your deployed HTTPS service; local development uses `http://localhost:8090`. The existing interface switches to real accounts, persisted preferences, backend-ranked feed/search, details, bookmarks, GitHub metrics, releases and weekly reading lists when configured. No configured origin means an explicitly labeled sample preview. Live failures never fall back to fabricated news.

## Layers

REST controllers validate DTOs → services implement authentication, preferences, normalization, ingestion, scoring, content and digests → JPA repositories handle user/content entities, while parameterized JdbcTemplate queries handle relational joins and transactional association writes → PostgreSQL. Flyway creates the schema and source/technology metadata, not fake news.

JWT sessions are HttpOnly cookies with server-side session revocation. Every mutation obtains a fresh CSRF token. User roles are a separate table, and administration is authorized by Spring Security. Provider credentials stay in the Java host's secret manager, not in browser code or Lovable's unrelated server runtime.

The Java runtime was installed in the sandbox and tested against local PostgreSQL, but that is not persistent hosting. The browser end-to-end test supplied only the local API origin at test time; no API data or responses were simulated. Published live operation requires deploying Java and setting its real origin. The screenshot/sample preview remains available until then.
