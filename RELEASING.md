# Releasing Overline web

Vercel builds `master` pushes and merges for production in `team-shady/cockblock`. Other branches get preview URLs. Keep `OVERLINE_WEB_CD` unset to avoid duplicate releases. GitHub Actions checks run independently and do not gate native builds. Set the preview API origin to an isolated API before testing the gateway.

## Live pilot routing

Use [overline-pilot.vercel.app](https://overline-pilot.vercel.app) for sign-in, agents, webhooks and public links. The personal Vercel project now serves only routing rules. It sends API, auth, installer, heartbeat, health and internal requests directly to the team API and other requests to the team web project. Production pushes to either master affect the live pilot. Use a branch for review.

The existing Supabase database and the single 30-second Cron job are unchanged. Cron still posts to the pilot's /internal/tick. Keep the original pilot origin for passkeys. The restricted database connection, CA and worker token are configured on the production API. Never put them in previews. After a release check /health for both services online, /app, /demo, /status/pilot and /install.sh. Verify the worker heartbeat advances.

For a service regression restore its previous working team deployment. For a routing failure promote the last compatible combined deployment from the personal project's history after checking schema compatibility. Keep one scheduler. The router source is in [the web repository](https://github.com/shady-labs/cockblock/blob/master/deploy/pilot/config.json). To rebuild it, copy only that file to .vercel/output/config.json in an empty directory linked to the personal pilot, set .vercel/output/builds.json to `{"target":"production"}`, stage with `vercel deploy --prebuilt --prod --skip-domain`, test the candidate, then promote it. No router deployment is needed for normal releases.

## Alternative release through GitHub Actions

Use these instructions only if switching away from native Git deployments. The [workflow](.github/workflows/overline.yml) runs **Web build and tests** on each branch push and PR. No production secrets are required by checks. Only successful master pushes or manual Actions runs on master can release. Keep `OVERLINE_WEB_CD` unset until ready.

1. Use a separate Vercel project for this repository. Disable parallel automatic Git deployments. Set the web runtime variable `OVERLINE_API_ORIGIN` to the exact credential-free HTTPS API origin. The API must trust the stable browser hostname. Preserve the original hostname at cutover so existing passkeys still work. The build publishes browser assets under public/assets and generates the React server renderer in dist. Use npm run build for the Vercel build command. Do not reuse a project that still has database credentials.
2. Restrict write access and protect master with the CI check. Restrict the GitHub `production` environment to master. If the organization plan lacks these controls, leave CD off. Review inherited permissions before storing any secrets.
3. Set environment variables `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` and `RELEASE_ORIGIN` (exact HTTPS origin of this project without a trailing slash). Add an expiring, dedicated `VERCEL_TOKEN` environment secret. No Supabase credentials are required.
4. Set repository variable `OVERLINE_WEB_CD` to `enabled`. Run the workflow on master. Unset it to pause future releases.

A candidate is built from the tested commit without changing aliases. The job checks that master still matches. It promotes the web candidate and checks the UI assets, demo, admin gate and API health through the gateway. Check the production alias if a release fails. Restore the last compatible deployment on Vercel when needed. Committed database changes require a forward fix. Coordinate API changes with the other repository.
