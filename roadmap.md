# DevPulse roadmap

- [x] Add 3,697 line-by-line explanations across 43 DevPulse frontend and Java application files; source equivalence verified, 20 tests passed, and preview selection/save/detail flow verified without runtime errors.
- [x] Add detailed inline explanations and a reading guide for the frontend and Spring Boot flow; 10 frontend and 10 Java tests passed, code-equivalence checks and preview save/detail flow verified.
- [x] Phase 1 frontend increment: Interactive dark dashboard, technology selection, search, saved items and mobile navigation; seven tests passed and preview flow verified.
- [x] Create a separately deployable Java 21 / Spring Boot / PostgreSQL backend, Flyway schema, security and preferences.
- [x] Implement and execute real GitHub, DEV.to, Hacker News, RSS/Atom and OSV ingestion; all ten configured sources returned SUCCESS.
- [x] Implement server-side personalization, search, bookmarks, releases, security and deterministic weekly reading-list digests.
- [x] Connect frontend authentication and live views without redesigning the interface; live-origin mode verified locally.
- [x] Execute 15 Java tests and an authenticated end-to-end flow; provide Windows setup, Docker configuration and served OpenAPI documentation.
- [x] Prepare Render Blueprint and setup instructions for the separate Java service and private PostgreSQL.
- [x] Explain website publishing versus separate Java deployment.
- [x] Switch the deployment template to Render Free + Supabase Free (user chose Supabase over Neon); migrations checked in a private schema.
- [ ] Production hosting — waits for the user to create a Supabase Free project, connect their repository in Render, and type the database values and a private signing secret into Render; then verify the service and connect the website.
- [ ] SMTP delivery verification — requires externally configured mail credentials and explicit activation.
- [ ] Docker execution verification — Docker is unavailable in this sandbox; configuration and Java packaging were checked separately.
- [x] AI "Ask the Code Flow" page grounded in the documented flow

- [x] AI article analysis runs solely in Spring Boot via the shared Ollama `ChatClient` (frontend is UI-only for this feature)
