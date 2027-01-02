# Deploy the Java service on Render

This is a deployment template, not an already running deployment. Your website remains hosted on Lovable at https://getdevpulse.xyz; Render runs the separate Java API and PostgreSQL. Publishing the website does not deploy Java.

## Create the services

1. Sign in at https://dashboard.render.com and connect the GitHub repository containing this project. Keep the repository private if it contains private source; do not make it public to deploy.
2. Choose **New → Blueprint**, select the repository and branch containing `render.yaml`, and review the resources. The template uses paid plans (2 GB Java service and 256 MB PostgreSQL) in Singapore. Review Render's displayed monthly estimate before applying; no purchase or deployment is performed by adding these files.
3. When prompted for `JWT_SECRET`, use a password manager to generate a random value of at least 64 characters. Enter it only in Render, never in chat or committed files. Database credentials are linked automatically over Render's private network; external database access is blocked.
4. Apply the Blueprint. The Dockerfile compiles Java 21 and starts the application with the `render` profile. Do not select the `local` profile: it enables a public demo account and insecure local cookies.
5. Read the build and runtime logs. Startup must complete Flyway migrations and the `/actuator/health` check must pass before connecting the website. This template has not been built in Docker or deployed here.

## Connect the website

1. In the Render web service settings, add **api.getdevpulse.xyz** as a custom domain. Enter only the DNS records Render displays in your domain provider. Leave the existing website DNS records unchanged.
2. Wait for Render to verify the domain and HTTPS. Use this same-site address rather than the default `onrender.com` URL for browser sign-in; third-party cookie restrictions can break sign-in across unrelated sites.
3. Set the website's public `VITE_API_BASE_URL` to `https://api.getdevpulse.xyz` (no `/api/v1` suffix). This setting is not a secret. Then publish the website changes in Lovable. Do not enable it before the API is healthy: live failures intentionally do not fall back to sample content.
4. Verify registration, sign-in, selecting topics, loading the feed, saving an article, and logout on the published website. Also check a private browser window. The production site may initially have no feed items while source ingestion runs.

## What this template does not provide

- **Article AI:** current Spring code uses Ollama. Render's Java container does not install Ollama or a model. To enable this feature, separately supply a reachable Ollama service with the selected model and configure `OLLAMA_BASE_URL` and `OLLAMA_MODEL` on Render. Do not expose an unauthenticated Ollama service publicly. No Ollama deployment or model hosting cost is included here.
- **Password-reset email:** delivery remains disabled until SMTP settings are supplied and delivery is verified.
- **Java packaging verification:** Maven and Docker execution have not been verified in this preparation step. If the Render build fails, share the non-secret error lines; do not share environment-variable values.
- **Production acceptance:** schema validation of the template is not a runtime or security certification. Confirm build, health, authentication, ingestion and AI separately.

References: [Render Blueprints](https://render.com/docs/blueprint-spec), [compute plans](https://render.com/docs/compute-plans), [health checks](https://render.com/docs/health-checks).