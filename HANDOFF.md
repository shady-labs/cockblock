# Overline web handoff

This is [shady-labs/cockblock](https://github.com/shady-labs/cockblock), the private frontend repository. See [README.md](README.md) for the component map. The [API repository](https://github.com/shady-labs/cockblock-api) owns authentication, authorization, agent builds, monitoring, storage, webhooks, scheduled work and database changes.

## What moved

- The dashboard entry in src/client/app.mjs handles browser events and navigation. Components render reusable controls and charts. Features handle domain-specific interactions. Pages coordinate data refresh. The demo uses in-memory state and disallows network requests.
- The server in src/site.mjs serves the web shells and checks admin and visit access through the API before returning privileged HTML. Keep the gateway allowlist narrow. The frontend never needs a database, scheduler or migration credential. Keep deployment secrets in the web production environment only.
- Use Node 24. Run npm ci, npm test, npm run build and npm start. The demo works independently. For account testing start the API with PostgreSQL on port 4388, trust http://localhost:3000 there and browse that web origin. The UI defaults to Light and supports Graphite.
- Configure OVERLINE_API_ORIGIN on a separate web project. Preserve the browser hostname for passkeys and avoid reusing a project with old API credentials. Follow [release setup](RELEASING.md). OVERLINE_WEB_CD is opt-in.

## History, checks and rollout

- This master branch was filtered from the combined repo by path. Earlier commit IDs changed. The personal repository retains its original history. Start new branches here and update this file before every push.
- Local tests passed in both repos. Chrome with a disposable database and a virtual passkey verified the two servers together, including sign-in, role changes, workspace visits, demo navigation, the landing page and public status visibility. Both Actions workflows passed Actionlint. Check the [Actions runs](https://github.com/shady-labs/cockblock/actions) for hosted CI results.
- No hosted cutover was made in this split. The live pilot remains the combined build from 2b26605. Production release automation stays off until project settings, access restrictions and credentials are configured. Review the organization's default admin membership before adding deployment credentials.
