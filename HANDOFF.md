# Down Bad web handoff

## Shipping changes

Follow the [pull request workflow](README.md#pull-request-workflow) for every change, including docs. Branch from current `master`, update this handoff before each push and open a PR targeting `master`. Direct pushes, force pushes and deletion of `master` are blocked even for admins. No reviewer approval is required. Run local checks and inspect the Vercel preview before merging.

Check the preview at /demo. After merge, verify the production homepage and demo through the pilot hostname. Confirm the live deployment matches the merge commit. GitHub deletes eligible same-repository source branches automatically. After merge, switch to `master`, pull with `--ff-only` and prune stale remote references with `git fetch --prune`.

## Down Bad branding and console theme

The web app uses Down Bad branding, a pixel mark, Geist Mono, square status signals, and the same console tokens across the landing page, workspace, and public surfaces. Graphite is the default for fresh browser sessions. Saved preferences and public status page themes are respected. API and agent identifiers retain compatibility.

## React and TypeScript migration

- React now owns the web routes and workspace features. Express retains the same-origin API gateway and admin access checks. Browser entries and lazy chunks are generated with esbuild. The server bundle renders the homepage, guide pages and public status pages.
- Zustand owns theme and sidebar preferences. Forms, dialogs and resource loading stay inside their owning React features. See [SKILLS.md](SKILLS.md) for types, state and build conventions.
- Local verification covered type checking, automated tests including preview isolation and canonical passkey routing, demo isolation and mobile rendering, and passkey registration and sign-in with a disposable heartbeat monitor. The React frontend is deployed. Authenticated God Mode browser verification remains pending.


This is [shady-labs/cockblock](https://github.com/shady-labs/cockblock), the public frontend repository. See [the README structure](README.md#repository-structure) for the component map. The [API repository](https://github.com/shady-labs/cockblock-api) owns authentication, authorization, agent builds, monitoring, storage, webhooks, scheduled work and database changes.

## What moved

- The React entry in src/ui/main.tsx selects a page and the workspace layout selects a feature. The demo uses in-memory state and disallows network requests.
- The server in src/site.mjs serves the web shells and checks admin and visit access through the API before returning privileged HTML. Keep the gateway allowlist narrow. The frontend never needs a database, scheduler or migration credential. Keep deployment secrets in the web production environment only.
- Use Node 24. Run npm ci, npm test, npm run build and npm start. The demo works independently. For account testing start the API with PostgreSQL on port 4388, trust http://localhost:3000 there and browse that web origin. The UI defaults to Graphite and supports Light.
- Configure OVERLINE_API_ORIGIN on a separate web project. Preserve the browser hostname for passkeys and avoid reusing a project with old API credentials. Follow [release setup](RELEASING.md). OVERLINE_WEB_CD is opt-in.

## History, checks and rollout

- This master branch was filtered from the combined repo by path. Earlier commit IDs changed. The personal repository retains its original history. Start new branches here and update this file before every push.
- Local tests passed in both repos. Chrome with a disposable database and a virtual passkey verified the two servers together, including sign-in, role changes, workspace visits, demo navigation, the landing page and public status visibility. Both Actions workflows passed Actionlint. Check the [Actions runs](https://github.com/shady-labs/cockblock/actions) for hosted CI results.

## First GitHub verification

The [initial push run](https://github.com/shady-labs/cockblock/actions/runs/51629584185) returned `startup_failure` with zero runner jobs. GitHub-generated Dependabot runs failed at startup in both repositories too. There were no check annotations or job logs from the API. Check the latest run summary and organization Actions settings before enabling production releases. The cause is unconfirmed.

Verified both GitHub repos by cloning master into separate local folders. Each history contained 15 filtered commits plus the split commit. Clean installs passed five web and five API tests, JavaScript syntax checks, the browser asset build, agent shell syntax, Go vet, race tests and Linux compilation. The pilot and personal GitHub repository were unchanged.

## Native Git deployments

Vercel builds merges into `master` for production in `team-shady/cockblock`. Other branches get preview URLs. Keep `OVERLINE_WEB_CD` unset to avoid duplicate releases. GitHub Actions checks run independently and do not gate native builds. Set the preview API origin to an isolated API before testing the gateway. Keep pilot credentials out of previews.

## Live pilot routing

Use [overline-pilot.vercel.app](https://overline-pilot.vercel.app) for sign-in, agents, webhooks and public links. The personal Vercel project now serves only routing rules. It sends API, auth, installer, heartbeat, health and internal requests directly to the team API and other requests to the team web project. Merges into either repository’s `master` affect the live pilot.

The existing Supabase database and the single 30-second Cron job are unchanged. Cron still posts to the pilot's /internal/tick. Keep the original pilot origin for passkeys. The restricted database connection, CA and worker token are configured on the production API. Never put them in previews. After a release check /health for both services online, /app, /demo, /status/pilot and /install.sh. Verify the worker heartbeat advances.

For a service regression restore its previous working team deployment. For a routing failure promote the last compatible combined deployment from the personal project's history after checking schema compatibility. Keep one scheduler. The router source is in [the web repository](https://github.com/shady-labs/cockblock/blob/master/deploy/pilot/config.json). To rebuild it, copy only that file to .vercel/output/config.json in an empty directory linked to the personal pilot, set .vercel/output/builds.json to `{"target":"production"}`, stage with `vercel deploy --prebuilt --prod --skip-domain`, test the candidate, then promote it. No router deployment is needed for normal releases.

The [README structure](README.md#repository-structure) was checked against tracked paths. Update it when moving components. This documentation update requires no deployment.

Keep the direct Express import in src/index.mjs for Vercel framework detection. Without an isolated API origin, previews still serve the landing page and demo. API requests and privileged pages return 503 in that mode.

## Sign-in on deployment aliases

Set OVERLINE_APP_ORIGIN on the production frontend to the same public origin used by the API for passkeys. Direct /admin links send signed-out users to the canonical /app?admin-login URL. Direct /app links switch to that origin before starting a session. Keep demos and local development independent. Verify the redirect from both hosts and check that the passkey challenge uses the pilot hostname. Keep API origin validation enabled.
