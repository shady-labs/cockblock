# Overline web handoff

This is [shady-labs/cockblock](https://github.com/shady-labs/cockblock), the public frontend repository. See [the README tree](README.md#repository-structure) for the component map. The [API repository](https://github.com/shady-labs/cockblock-api) owns authentication, authorization, agent builds, monitoring, storage, webhooks, scheduled work and database changes.

## What moved

- The dashboard entry in src/client/app.mjs handles browser events and navigation. Components render reusable controls and charts. Features handle domain-specific interactions. Pages coordinate data refresh. The demo uses in-memory state and disallows network requests.
- The server in src/site.mjs serves the web shells and checks admin and visit access through the API before returning privileged HTML. Keep the gateway allowlist narrow. The frontend never needs a database, scheduler or migration credential. Keep deployment secrets in the web production environment only.
- Use Node 24. Run npm ci, npm test, npm run build and npm start. The demo works independently. For account testing start the API with PostgreSQL on port 4388, trust http://localhost:3000 there and browse that web origin. The UI defaults to Light and supports Graphite.
- Configure OVERLINE_API_ORIGIN on a separate web project. Preserve the browser hostname for passkeys and avoid reusing a project with old API credentials. Follow [release setup](RELEASING.md). OVERLINE_WEB_CD is opt-in.

## History, checks and rollout

- This master branch was filtered from the combined repo by path. Earlier commit IDs changed. The personal repository retains its original history. Start new branches here and update this file before every push.
- Local tests passed in both repos. Chrome with a disposable database and a virtual passkey verified the two servers together, including sign-in, role changes, workspace visits, demo navigation, the landing page and public status visibility. Both Actions workflows passed Actionlint. Check the [Actions runs](https://github.com/shady-labs/cockblock/actions) for hosted CI results.
- No hosted cutover was made in this split. The live pilot remains the combined build from 2b26605. The split services still need runtime configuration before cutover. Review the organization's default admin membership before adding deployment credentials.

## First GitHub verification

The [initial push run](https://github.com/shady-labs/cockblock/actions/runs/51629584185) returned `startup_failure` with zero runner jobs. GitHub-generated Dependabot runs failed at startup in both repositories too. There were no check annotations or job logs from the API. Check the latest run summary and organization Actions settings before enabling production releases. The cause is unconfirmed.

Verified both GitHub repos by cloning master into separate local folders. Each history contained 15 filtered commits plus the split commit. Clean installs passed five web and five API tests, JavaScript syntax checks, the browser asset build, agent shell syntax, Go vet, race tests and Linux compilation. The pilot and personal GitHub repository were unchanged.

## Native Git deployments

Vercel builds `master` pushes and merges for production in `team-shady/cockblock`. Other branches get preview URLs. Keep `OVERLINE_WEB_CD` unset to avoid duplicate releases. GitHub Actions checks run independently and do not gate native builds. Set the preview API origin to an isolated API before testing the gateway. Keep pilot credentials out of previews.

The split deployments are separate from the live [personal pilot](https://overline-pilot.vercel.app). Preserve its links, passkey origin and single scheduler until a planned cutover. The split API requires its own runtime configuration. Verify /health before directing users to it.

The [README directory tree](README.md#repository-structure) was checked against tracked paths. Update it when moving components. This documentation update requires no deployment.

Keep the direct Express import in src/index.mjs for Vercel framework detection. Without an isolated API origin, previews still serve the landing page and demo. API requests and privileged pages return 503 in that mode.
