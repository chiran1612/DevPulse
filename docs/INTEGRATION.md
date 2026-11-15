# DevPulse: frontend foundation

## Current scope
This increment is an interactive preview, not a production news or account service. All reading-list entries are explicitly labeled samples; dates, versions and repository statistics are deliberately omitted. Preview preferences and bookmarks live in memory and are not persisted. Authentication and administrator access are not simulated.

## Runtime
The hosted application uses React, TypeScript, Tailwind, shadcn controls and TanStack Start/Router. React Router and a hosted Java runtime are not supported in this environment. A separately deployed Spring Boot 3 / Java 21 application can provide the requested business logic.

## Future API contract
Use HTTPS and `/api/v1`. Return validated DTOs, never database entities. The browser-safe contract lives in `src/lib/devpulse.ts`. The frontend currently does not issue API calls because no deployment address is available.

- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`
- `POST /auth/forgot-password`, `POST /auth/reset-password`
- `GET /users/me`
- `GET /technologies`
- `GET /preferences`, `PUT /preferences`
- `GET /feed?page=0&size=20&discovery=strict`
- `GET /content/{id}`
- `POST /content/{id}/save`, `DELETE /content/{id}/save`
- `GET /search`, `GET /github/repositories`, `GET /releases`
- `GET /digests/weekly`

Use a consistent pagination response (`items`, `page`, `size`, `total`) and error response (`code`, `message`, `fieldErrors`, `requestId`). Content DTOs should provide verified `publishedAt`, canonical URL, source, technology tags, importance and relevance explanation. Do not reuse demonstration content as ingestion results.

## Backend requirements (not implemented)
Deploy Spring Boot independently with Spring Security, secure password hashing, refresh-token rotation, rate limiting and explicit CORS for the published frontend origin. Keep secrets in the deployment environment. Profiles need preferences and roles only. Verify role authorization server-side. Use Flyway for normalized PostgreSQL tables and indexes. Ingestion, deduplication, scoring, AI grounding and scheduled digests belong in backend services.

## Development and tests
Install with `bun install`; local frontend development uses `bun run dev`. Run `bunx vitest run src/test/devpulse.test.ts src/test/app-routing.test.tsx`. Build and deployment are managed by Lovable. No backend tests have been run, and there is no Spring Boot source, Docker stack or Flyway migration in this frontend increment.

## Next prerequisite
Supply a deployed Spring Boot API address and its OpenAPI contract before enabling live login, persistent saved items or real ingestion. No AI or email calls are made in this preview.