# Down Bad web handoff

## Cross-platform agent installation

Infrastructure → Add server suggests an OS based on the browser. Choose the actual target machine. Windows uses PowerShell, macOS uses Terminal, and Linux keeps its Docker installer. The desktop commands pin the SHA-256 values of the [agent-v1.0.0 release](https://github.com/shady-labs/cockblock-api/releases/tag/agent-v1.0.0) in src/ui/workspace/installation.ts. Update version and hashes together. Each command embeds a reversible, private enrollment payload. Never log it or include one in a screenshot.

Backend [PR #5](https://github.com/shady-labs/cockblock-api/pull/5) is live. All four public desktop downloads matched the dashboard pins. Local checks passed for nine web tests, the TypeScript build, command generation with a simulated session in both themes and mobile layout, and checksum rejection under PowerShell and zsh. Windows native runtime and login startup on each desktop platform still need on-device confirmation. The merge combines OS selection with five-second polling and steady chart windows. For release, verify /docs#servers, /install.sh and the pilot health endpoint after the frontend merge.

## Shipping changes

Follow the [pull request workflow](README.md#pull-request-workflow) for every change, including docs. Branch from current `master`, update this handoff before each push and open a PR targeting `master`. Direct pushes, force pushes and deletion of `master` are blocked even for admins. No reviewer approval is required. Run local checks and inspect the Vercel preview before merging.

Check the preview at /demo. After merge, verify the production homepage and demo through the pilot hostname. Confirm the live deployment matches the merge commit. GitHub deletes eligible same-repository source branches automatically. After merge, switch to `master`, pull with `--ff-only` and prune stale remote references with `git fetch --prune`.

## Steady infrastructure charts · local

- Replaced segmented blocks and the animated latest-value column with solid, evenly spaced report bars. Both styles use the selected window ending at the latest agent timestamp, so repeated reads do not move the plot. The five-minute window is the default.
- Infrastructure checks for new data quietly every five seconds when visible. The latest reading remains in the card header. Verified the build, seven Node tests, and Chrome checks for uneven timestamps, stable polling, time windows, line mode, and a newly received sample.

## Dashboard theme

- Applied the yellow, graphite, and purple treatment to shared workspace headings, cards, tables, and incident panels. No API or database changes. A clean build and seven tests passed. Chrome verified polling in a signed-in disposable workspace, where two reports submitted through the agent endpoint changed CPU from 37% to 61% without a reload.

## Infrastructure console · local

- Infrastructure lists servers in keyboard-navigable tabs. CPU, memory, disk, and network graphs show the latest agent reports. Bars are the default and Line is available in the chart switcher. Docker and private checks are expandable sections.
- The dashboard keeps Quick actions visible and places the rest of the sidebar controls in Workspace tools. Shared console dropdowns use keyboard navigation and CSS positioning under the existing content security policy. Console fields preserve native form validation and autofill. Yellow and purple distinguish actions and telemetry across both themes.
- The workspace continues to poll API infrastructure data while visible. Demo samples are simulated. The local API remains the PostgreSQL-backed Node process because the Go migration does not yet cover every dashboard route. Verified API and worker health, the frontend build, all seven Node tests, and Chrome checks for server tabs, updating demo samples, chart switching, disclosures, monitor creation, and mobile overflow. Changes are local.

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
- Configure OVERLINE_API_ORIGIN on a separate web project. Preserve the browser hostname for passkeys and avoid reusing a project with old API credentials. Follow [release setup](RELEASING.md).

## History, checks and rollout

- This master branch was filtered from the combined repo by path. Earlier commit IDs changed. The personal repository retains its original history. Start new branches here and update this file before every push.
- Local tests passed in both repos. Chrome with a disposable database and a virtual passkey verified the two servers together, including sign-in, role changes, workspace visits, demo navigation, the landing page and public status visibility.

## Local verification and workflow changes

Seven web tests, TypeScript checks and the frontend build passed. The cleanup PR removes only workflow configuration and updates documentation. Verify the Vercel deployment after merge.

The former GitHub Actions test and optional release workflow was removed after GitHub blocked jobs before startup. Vercel handles previews and production through its Git integration. Check the preview before merge and verify the live commit and pilot health afterward.

Verified both GitHub repos by cloning master into separate local folders. Each history contained 15 filtered commits plus the split commit. Clean installs passed five web and five API tests, JavaScript syntax checks, the browser asset build, agent shell syntax, Go vet, race tests and Linux compilation. The pilot and personal GitHub repository were unchanged.

## Native Git deployments

Vercel builds merges into `master` for production in `team-shady/cockblock`. Other branches get preview URLs. Run the [local checks](CONTRIBUTING.md) before merging. Vercel builds do not run the full test suite. Set the preview API origin to an isolated API before testing the gateway. Keep pilot credentials out of previews.

## Live pilot routing

Use [overline-pilot.vercel.app](https://overline-pilot.vercel.app) for sign-in, agents, webhooks and public links. The personal Vercel project now serves only routing rules. It sends API, auth, installer, heartbeat, health and internal requests directly to the team API and other requests to the team web project. Merges into either repository’s `master` affect the live pilot.

The existing Supabase database and the single 30-second Cron job are unchanged. Cron still posts to the pilot's /internal/tick. Keep the original pilot origin for passkeys. The restricted database connection, CA and worker token are configured on the production API. Never put them in previews. After a release check /health for both services online, /app, /demo, /status/pilot and /install.sh. Verify the worker heartbeat advances.

For a service regression restore its previous working team deployment. For a routing failure promote the last compatible combined deployment from the personal project's history after checking schema compatibility. Keep one scheduler. The router source is in [the web repository](https://github.com/shady-labs/cockblock/blob/master/deploy/pilot/config.json). To rebuild it, copy only that file to .vercel/output/config.json in an empty directory linked to the personal pilot, set .vercel/output/builds.json to `{"target":"production"}`, stage with `vercel deploy --prebuilt --prod --skip-domain`, test the candidate, then promote it. No router deployment is needed for normal releases.

The [README structure](README.md#repository-structure) was checked against tracked paths. Update it when moving components. This documentation update requires no deployment.

Keep the direct Express import in src/index.mjs for Vercel framework detection. Without an isolated API origin, previews still serve the landing page and demo. API requests and privileged pages return 503 in that mode.

## Sign-in on deployment aliases

Set OVERLINE_APP_ORIGIN on the production frontend to the same public origin used by the API for passkeys. Direct /admin links send signed-out users to the canonical /app?admin-login URL. Direct /app links switch to that origin before starting a session. Keep demos and local development independent. Verify the redirect from both hosts and check that the passkey challenge uses the pilot hostname. Keep API origin validation enabled.
