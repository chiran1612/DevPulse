# DevPulse Spring Boot backend

Java 21, Spring Boot 3.5, Spring Security, JWT, Spring Data JPA/Hibernate, PostgreSQL 17, Maven, Flyway, JUnit 5 and Mockito.

## Windows local setup

Install Java 21, Maven 3.9+, Docker Desktop and Bun. Clone/download the project source. No existing backend URL is needed for local development.

1. Open PowerShell in `backend` and copy `.env.example` to `.env`.
2. Fill `DATABASE_PASSWORD` and `JWT_SECRET` using a password manager/secret manager. JWT secret must contain at least 64 characters. Never commit the populated file. Ensure your local Git ignore rules exclude `.env` and `backend/target/`; the Lovable root ignore file is platform-managed.
3. For local HTTP set `COOKIE_SECURE=false`. Production requires HTTPS and `COOKIE_SECURE=true`.
4. Start PostgreSQL and Java:

```powershell
docker compose up --build -d
docker compose logs -f backend
```

5. At the repository root create a local `.env.local` containing the non-secret setting `VITE_API_BASE_URL=http://localhost:8090`. Install and run the frontend:

```powershell
bun install
bun run dev -- --port 8080
```

Open `http://localhost:8080`. Register, select technologies, and wait for ingestion, or sign in with the local demo account below. The first scheduled run starts approximately 15 seconds after the backend starts. No articles are seeded by migrations.

### Local demo account

Docker Compose activates the `local` Spring profile, which creates one demo account at startup when it does not already exist:

- Email: `demo@devpulse.local`
- Password: `DevPulseDemo123!`

The account is always `USER`, never `ADMIN`. It starts with `related` discovery, `Intermediate` experience, and Java/Spring Boot/React preferences, with Spring Boot as the only priority. The password is intentionally public and is only appropriate for local development.

Seeding happens after Flyway and checks the normalized email first, so restarts and rebuilds do not create duplicate users, roles, settings, or preferences. It is not a Flyway migration. Without an explicit override, the default and production profiles never create the account. To skip it under the `local` profile, set `DEMO_USER_ENABLED=false` (or `app.demo-user.enabled=false`) in the backend environment; `backend/.env.example` lists the commented switch.

### Run Java without Docker

Start the database with `docker compose up -d postgres`. Set environment variables in your terminal using values from your local secret manager: `DATABASE_URL=jdbc:postgresql://localhost:5432/devpulse`, `DATABASE_USER`, `DATABASE_PASSWORD`, and `JWT_SECRET`. Then run:

```powershell
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

Maven does not automatically load `.env`; Docker Compose does. Do not paste secrets into shared terminal transcripts.

## Tests

Use a **dedicated empty test database**, never production. Set `DATABASE_URL`, `DATABASE_USER`, `DATABASE_PASSWORD` for that database, then:

```powershell
mvn test
```

The integration suite uses real PostgreSQL and calls actual external APIs, so internet access is required. It persists isolated test accounts and test-only article fixtures in that database. The test context generates an ephemeral signing key; deployment secrets are never generated or committed by application source. Mockito uses the subclass mock maker for compatibility with restricted environments.

Frontend tests from the repository root:

```powershell
bunx vitest run src/test/devpulse.test.ts src/test/app-routing.test.tsx src/test/spring-api.test.ts
```

## REST and OpenAPI

Swagger: `http://localhost:8090/swagger-ui.html`; JSON: `/v3/api-docs`.

All app endpoints start with `/api/v1`. GET `/auth/csrf` returns a token; send it as `X-XSRF-TOKEN` for mutations and include cookies. JWT sessions are HttpOnly cookies, not browser storage. `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`; `/users/me`; `/technologies`; GET/PUT `/preferences`; `/feed`, `/search`, `/saved`, `/history`, `/github/repositories`, `/releases`, `/security`; `/content/{id}`; POST/DELETE `/content/{id}/save`; POST `/content/{id}/view`; `/digests/weekly`; POST `/digests/{id}/read`.

Feed supports `search`, `category`, `source`, `important`, `sort=relevant|latest|important`, `page`, `size` (1–100), and ISO-8601 `since`. Discovery mode is read from persisted preferences. Pagination operates over a maximum 1,000 filtered recent candidate items; totals describe that window, not the entire archive.

Admin-only endpoints: GET `/admin/sources`, PUT `/admin/sources/{id}` with `{ "enabled": true }`, POST `/admin/sources/{id}/sync`, POST `/admin/sync`, GET `/admin/sync-history`. New accounts are always USER. Administrator grants require a trusted DBA to insert into `user_roles`; there is no public role-assignment endpoint.

## Sources and credentials

- RSS/Atom: official Spring and PostgreSQL feeds. XML external entities/DTDs are rejected.
- DEV.to: public Java articles endpoint.
- Hacker News: official top-story and item APIs.
- GitHub: official repository search and Spring Boot, React, Docker, Java release APIs. Public requests work without credentials but have low quotas. Supply optional `GITHUB_TOKEN` in your external deployment secret manager for higher limits; never expose it to React.
- OSV: official Maven package advisory query for Spring Security.

Each source has synchronization history, inserted/fetched counts and safe failure codes. Ingestion enforces timeouts, bounded responses, retry of timeouts/server failures and validated redirects. Rate limits are recorded and retried at the next scheduled run. Canonical URLs and content fingerprints have database uniqueness constraints. Missing source publication dates are skipped, not fabricated. Repository dates mean last updated; other dates reflect publication.

## Deployment and limitations

For the free deployment template (Render Free web service + Supabase Free PostgreSQL) and step-by-step setup, see [`docs/RENDER.md`](../docs/RENDER.md). Adding the template does not provision hosting.

Deploy the container to a Java-capable host with managed PostgreSQL. Configure private runtime secrets there, exact comma-separated `FRONTEND_ORIGINS`, and the published `FRONTEND_URL`. Configure the frontend's public `VITE_API_BASE_URL` to your deployed HTTPS origin. This repository does not provision an external host. Lovable hosting cannot run this Java service, and sandbox Java/PostgreSQL processes are temporary. Browser third-party cookie restrictions may require same-site domains or a trusted reverse proxy.

Passwords use BCrypt; session rows allow immediate logout/revocation. Sessions expire after one hour and require sign-in again; refresh-token rotation is not implemented. CSRF and role checks are server-side. Auth rate limiting is in-memory per instance; production multi-instance deployments need shared gateway limits. Production security review, load testing and Docker execution are not verified here.

Password-reset logic is implemented, but delivery requires explicit SMTP configuration (`MAIL_ENABLED=true`, host/user/password/from). SMTP delivery is not tested and remains disabled. Weekly digests are deterministic relevant reading lists, not AI-generated summaries. AI explanations, digest PDF export, previous-version comparison, PostgreSQL version parsing and admin management UI are not implemented in this increment. Security advisories and source-supplied release bodies remain linked to their original sources; breaking changes are not algorithmically inferred.
