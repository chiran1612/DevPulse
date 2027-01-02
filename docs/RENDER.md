# Deploy the Java service for free: Render Free + Supabase Free

This is a deployment template, not an already running deployment. Your website remains hosted on Lovable at https://getdevpulse.xyz. Render runs the separate Java API; a Supabase project that you own holds its PostgreSQL database. Publishing the website does not deploy Java.

## Cost and limits (review before deploying)

Read from render.com/docs/free, render.com/pricing and supabase.com/pricing on 2 Jan 2027. Both are $0/month; the providers' own pages are authoritative and can change.

| Service | Plan | Limits that affect DevPulse |
| --- | --- | --- |
| Render web service | `free` | 512 MB RAM. Spins down after 15 minutes without requests and takes about a minute to wake. 750 instance hours per workspace per month. Render may restart it at any time and says not to use free instances for production. Custom domains and HTTPS are included. |
| Render workspace | Hobby | $0. 5 GB outbound bandwidth included per month. No card required for free services. |
| Supabase database | Free | 500 MB database, shared CPU, 500 MB RAM, 5 GB egress. Paused after 1 week of inactivity (restore it from the Supabase dashboard). At most 2 active free projects per account. No automatic backups on Free. |

What these limits mean in practice:

- The first visit after a quiet period waits about a minute while the Java service wakes; the website shows its loading or error state during that time.
- Hourly source ingestion and the Monday digest only run while the service is awake.
- If nobody uses the site for a week, the database pauses and sign-in fails until you restore it in Supabase.
- 512 MB is tight for this Spring Boot service. `JAVA_TOOL_OPTIONS` in `render.yaml` is sized for it, but this has not been run on Render. An out-of-memory restart means the free instance is too small.

## Connections, in order

1. **Lovable → GitHub:** this project synced to a GitHub repository (already your existing repository).
2. **Supabase account → new project:** you create it and choose the database password. Region: Singapore, to match Render.
3. **Render → GitHub:** grant Render access to that one repository only.
4. **Render → Supabase database:** three values typed into Render (`DATABASE_HOST`, `DATABASE_USER`, `DATABASE_PASSWORD`), taken from Supabase's **Session pooler** connection details. Traffic is encrypted (`sslmode=require`).
5. **Render signing secret:** `JWT_SECRET` typed into Render.
6. **Domain provider → Render:** one DNS record for `api.getdevpulse.xyz`.
7. **Website → API:** the website's `VITE_API_BASE_URL` set to that address, then republished.

No payment card is part of this list. If any screen asks for one or shows a price above $0, stop.

## 1. Create the Supabase database

1. Sign in at https://supabase.com, create a project on the **Free** plan in **Southeast Asia (Singapore)**, and generate the database password with a password manager.
2. Open **Connect** and choose **Session pooler** (port 5432). Note the host (looks like `aws-0-ap-southeast-1.pooler.supabase.com`) and the user (looks like `postgres.<project-ref>`). Do not use **Direct connection** (IPv6-only; Render is IPv4-only) or **Transaction pooler** (port 6543; breaks Hibernate prepared statements).
3. Do not create tables. On first start the Java service creates a private `devpulse` schema and runs its Flyway migrations there. Keeping tables out of `public` matters: Supabase's Data API exposes `public` to the internet. Do not add `devpulse` to the Data API's exposed schemas.

## 2. Create the Render service

1. Sign in at https://dashboard.render.com and connect the GitHub repository. Keep it private if it holds private source.
2. Choose **New → Blueprint**, select the repository and the branch containing `render.yaml`. The review screen must list one web service, `devpulse-api`, on the **Free** instance type, and no database.
3. Enter the prompted values in Render only, never in chat or committed files:
   - `DATABASE_HOST`: the Session pooler host
   - `DATABASE_USER`: the Session pooler user, including the `.project-ref` part
   - `DATABASE_PASSWORD`: the Supabase database password
   - `JWT_SECRET`: a new random value of at least 64 characters
4. Apply. The Dockerfile compiles Java 21 and starts with the `render` profile. Never select the `local` profile: it enables a public demo account and insecure cookies.
5. Read the logs. Startup must finish the Flyway migrations and `/actuator/health` must pass before you connect the website.

## 3. Connect the website

1. In the Render service settings add **api.getdevpulse.xyz** as a custom domain and enter only the DNS record Render displays at your domain provider. Leave the existing website records unchanged.
2. Wait for Render to verify the domain and HTTPS. Use this same-site address, not the `onrender.com` URL: browsers can block sign-in cookies across unrelated sites.
3. Set the website's public `VITE_API_BASE_URL` to `https://api.getdevpulse.xyz` (no `/api/v1` suffix; not a secret) and publish in Lovable. Do this only once the API is healthy: live failures intentionally do not fall back to sample content.
4. Verify registration, sign-in, topic selection, the feed, saving an article and logout on the published site, including in a private window. The feed can be empty until the first ingestion run finishes.

## What this template does not provide

- **Article AI in live mode:** the Spring code uses Ollama, which is not hosted here and does not fit a 512 MB free instance. The feature stays unavailable in live mode until a reachable Ollama service is configured (`OLLAMA_BASE_URL`, `OLLAMA_MODEL`).
- **Password-reset email:** disabled until SMTP settings are supplied and delivery is verified.
- **Verification:** the YAML is syntactically valid and the migrations were run against a non-`public` schema in a local PostgreSQL. The Docker build, the 512 MB memory fit, and the Supabase connection have not been run. If the Render build or start fails, share the non-secret error lines, never environment values.
- **Production readiness:** both providers describe these free plans as for hobby and testing use.

References: [Render free](https://render.com/docs/free), [Render Blueprints](https://render.com/docs/blueprint-spec), [Supabase pricing](https://supabase.com/pricing), [Supabase connections](https://supabase.com/docs/guides/database/connecting-to-postgres), [Supabase IPv4/IPv6](https://supabase.com/kb/troubleshooting/supabase--your-network-ipv4-and-ipv6-compatibility-cHe3BP).
