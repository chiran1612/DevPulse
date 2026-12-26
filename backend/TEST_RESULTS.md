# Executed verification

Executed on 15 November 2026 with Java 21.0.12, Maven 3.9.12 and PostgreSQL 17.11 in an isolated sandbox database.

- Maven: **15 tests passed, 0 failures, 0 errors, 0 skipped**.
- Frontend Vitest: **10 tests passed**, including fresh CSRF tokens, cookie attachment, failure propagation and absent-origin behavior.
- PostgreSQL Flyway migrations and Hibernate schema validation completed.
- Rules: strict exclusion, Spring priority ranking, related/explore modes, URL tracking removal, normalized fingerprints, precise Java/JavaScript tags, invalid JWT rejection, pagination bounds.
- Integration: registration, BCrypt hashing, login rejection, no unauthorized role assignment, protected APIs, CSRF rejection, admin denial for USER, logout session revocation, JPA reads, duplicate insertion rejection, preferences, search, owner-scoped bookmarks and history.
- Mocked source failure: unavailable source records FAILED without content insertion.
- Real ingestion: all **10 configured sources completed SUCCESS** on the final run: Spring Blog, PostgreSQL RSS, DEV.to Java, Hacker News, GitHub Java, Spring Boot releases, React releases, Docker releases, Java releases, OSV Spring Security advisories. Duplicate runs correctly reported zero new insertions for unchanged content. Earlier React redirect and Java oversized-payload failures were fixed and rerun.
- Browser: real registration → select Java/Spring Boot → persisted personalized feed → save → saved UI reads back after reload → detail → search → releases → weekly digest read → mobile layout → logout → login → saved item reads back. Final run recorded **zero runtime errors**. API responses were real; only local API-origin configuration was supplied by the test.
- OpenAPI JSON served successfully with **30 paths**.

Not verified: Docker execution (Docker unavailable), production hosting, SMTP delivery, multi-instance rate limiting and production load/security review. Test accounts/fixtures belong only to the temporary test database and are not deployed by migrations.
