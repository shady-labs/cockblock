# down bad web handoff

## Sprint 4.9 · One browser decision

Ship API migration 018 and check runtime and worker health before rolling out the web. Roll back web first, keep SQL additive. The web works with published agent v1.4.0 by offering Both and an endpoint field in /connect. [Agent #36](https://github.com/shady-labs/downbad-agent/pull/36) adds optional prefill in source. Never instruct assistants to set the endpoint environment variable on a binary without support. A new signed release and verification of all downstream pins are separate release steps. [Skills #27](https://github.com/shady-labs/downbad-skills/pull/27) follows the live guide.

- `Connect.tsx` reviews an exact, immutable proposal or an optional browser entry. Existing host-only approval is unchanged. The signed-in browser posts one decision to the same device request. No separate monitor permission or MCP key. Keep the code and endpoint out of URLs, logs and persistent browser storage.
- A first accepted report triggers creation or reuse and linking on the API, even if the user closed the page. For desktop also wait for the running signal. Progress reports the monitor separately from the server and waits for a timestamped result. A failure never means the host needs another install. Review linked monitors, quota and matching endpoints first.
- `Coverage.tsx` and `Linked.tsx` offer existing-host recovery through a workspace-bound POST /app/api/links with serverId, expectedName and monitorTarget. The dashboard session authorizes the action. Preserve the separate manual link contract.
- Rehearsed new account → one approval → browser closed → simulated host report → reload → linked private monitor → duplicate-safe reuse with local Go, TLS PostgreSQL and Chrome. Also checked server-only setup, denial and legacy endpoint entry, both themes, existing hosts and review of linked results. Production checks stay read-only. No customer VM used.

## Sprint 4.8 · Unified onboarding

Deploy [API #119](https://github.com/shady-labs/downbad-infra/pull/119) with additive migration 017 before the web change. Then merge [agent #35](https://github.com/shady-labs/downbad-agent/pull/35) and [skills #26](https://github.com/shady-labs/downbad-skills/pull/26). Keep v1.4.0 and all installer pins. Roll back the web first and leave the link table intact.

- Start at `Workspace.tsx` → `AddMonitoring.tsx`. Provider CLI JSON is a one-time local snapshot. `cloud.ts` accepts up to 500 projected records. Never forward the inventory to the API, URL, prompt or storage. Check the host in its own session. Windows collects host metrics only.
- `Auth.tsx` and `Connect.tsx` retain the pending approval through passkey setup. Only a received sample confirms host reporting. Check Infrastructure before attempting a reinstall. For a separate endpoint, use the completion shortcut or select an existing monitor.
- `Linked.tsx` and `Monitors.tsx` use a dashboard session at /app/api/links. Submit the reviewed monitor target when linking, including an empty string for heartbeats. Reload after a conflict. If monitor creation succeeds and linking fails, reuse the saved monitor. Replacing the target drops its links. History comparisons are bounded to the available samples.
- Local checks include typecheck, build, 63 tests, desktop/mobile Chrome in Light and Graphite, and a disposable PostgreSQL rehearsal with passkeys, a simulated headless host and a linked check after reload. No test on a customer VM. After merge check both live origins, guide copy, demo navigation, API health and new worker observations.

## Agent lifecycle · v1.4.0

Verified [v1.4.0](https://github.com/shady-labs/downbad-agent/releases/tag/v1.4.0) at 2612dc0 against the trusted signature, nine release asset digests and the tagged Go module. The six native builds reproduced independently. The dashboard, machine guide, signed manifest fixture and legacy helpers use the same release. [Gateway #84](https://github.com/shady-labs/downbad-interface/pull/84) and [API #117](https://github.com/shady-labs/downbad-infra/pull/117) merged. Ship this UI only after the API installer matches the signed install.sh and the new migration is active. Track three-platform upgrade verification in [agent #34](https://github.com/shady-labs/downbad-agent/pull/34). The web gateway forwards Downbad-Agent only for POST /v1/agent/report. The updater authenticates directly with its existing host token on /v1/agent/updates. Only dashboard sessions may change preferences via /app/api/servers/:id/updates. No MCP or assistant permission is needed.

Infrastructure → Agent updates shows a checksum-pinned local command to already enrolled hosts. It contains no server data or credentials. A managed host exposes its last reported build and update status, a queued check, automatic or manual mode, an optional stable pin and UTC window. The one-time migration upgrades and schedules the local helper. Manual mode retains scheduled checks. Set `DOWNBAD_AUTO_UPDATE=0` at install time to skip the schedule. Follow the Linux retirement instructions in /docs#retire-linux before container or service removal. Confirm the new report before calling it complete. A failed check may leave a pending request. Check scheduler health and use the last reported build to confirm recovery.

Local Node 24 build, 59 tests, npm start, local machine guide and docs passed. Verified both helpers and all six pinned hashes in the served machine guide and generated upgrade commands. External Chrome passed scripts/check-updates.mjs across 320, 390 and 1366px in both themes with synthetic data. Quality, public pages, onboarding, assistant and access rehearsals passed. Check the hosted Windows enrollment fixture and preview SHA before merging. Confirm /connect and both enrollment helpers, verify the live guide on both aliases and test migration on an enrolled machine without re-enrollment. For rollback, restore the previous UI and pins together while keeping report header forwarding and additive API support for deployed helpers. Reverting the dashboard alone does not disable existing host schedules. Use manual mode on affected hosts before pausing a rollout.

## Compatibility · agent report gateway

The gateway preserves the optional Downbad-Agent build identifier only for POST /v1/agent/report. It still drops ambient cookies from bearer endpoints. Legacy hosts send no identifier. The API validates the metadata and continues to own authentication. Keep this forwarding rule when changing the dashboard or rolling back release pins.

Node 24 build, typecheck and all 55 tests passed with isolated upstream fixtures. Check the preview SHA and verify the gateway before rolling out new agents. No download, updater, database or permission changes in this step.

## Go maintenance · Agent v1.3.2

The [agent release](https://github.com/shady-labs/downbad-agent/releases/tag/v1.3.2) matches master commit fef4885. Verified all nine GitHub digests, the signed manifest, all seven payload hashes, the clean Go module and the Linux install script bytes against the reviewed build. Existing services retain their version and identity.

Keep the tagged download URL and digest together in the legacy Linux enrollment helper. The previous installer digest no longer matched the rolling endpoint. The new regression test failed on the previous pairing and passed with a signed release. The manual Linux dashboard path still uses the API’s installer. Keep CLI v1.1.2 distribution under API control.

Node 24 build and 54 tests passed. The local guide, both enrollment helpers and public tagged Linux download matched the verified pins. External Chrome passed public and onboarding checks on phones and desktop in both themes. Check hosted PowerShell and current preview before merging. Coordinate the API installer first. Verify /get-started.md, /enroll.sh and /enroll.ps1 on both domains after rollout. For rollback retain the tagged Linux installer and restore the signed v1.3.1 fixture and corresponding pins together.

## Sprint 4.7 · Delivery

The agent v1.3.1 release passed hosted native and packaging checks. Verified its nine assets, signature, module and installer before pinning downloads. Keep CLI distribution separate through the API’s served version. The new CLI review ships in v1.1.1.

The compatible [API](https://github.com/shady-labs/downbad-infra/pull/109) shipped first. Its production build applied migration 015 and passed Go preflight. The pilot returned fresh samples and denied signed-out workspace reads. Verify the final rollout and issue evidence on the [board](https://github.com/orgs/shady-labs/projects/1/views/9).

- [Data integrity](https://github.com/shady-labs/downbad-infra/issues/98) — Removal is bound to the workspace, ID and name shown at confirmation. The replacement screen requires review, offers a separate monitor and sends the original target for comparison. Avoid restoring clients that omit these checks.
- [Monitoring reliability](https://github.com/shady-labs/downbad-infra/issues/99) — Use observation time, sample count and coverage. Preserve manual status, known failures and blank intervals. Check worker completion separately from heartbeat. Webhook tests use delivery IDs.
- [Agent reliability](https://github.com/shady-labs/downbad-agent/issues/28) — Reissue requires confirming the expired unused setup before starting again. A claimed server needs a report, not a new install. Keep desktop and Linux pins synchronized with the verified release. Existing machines keep their installed version.
- [Customer experience](https://github.com/shady-labs/downbad-interface/issues/72) — The four integration groups retain legacy routes. Account settings support verified backup passkeys. Keep the dotted surface, lowercase radar label, compact navigation and both themes.

Run npm ci --ignore-scripts, npm run build and npm test with Node 24. In a disposable checkout with Playwright and external Chrome run scripts/check-{quality,public,access,assistants,onboarding}.mjs individually with Node. The passkeys and journey scripts require a disposable Go and PostgreSQL environment through localhost port 34875 with no external worker. Never point them at a live workspace. Tests cover desktop, phone, keyboard, cancellation, access retirement, replacement, manual status publication, webhook queuing, and two virtual authenticators. Native OS and service checks belong to the agent release. Screenshots use synthetic data.

For rollback restore the previous web deployment before reverting a dependent API. Retain SQL and correct migrations forward. Keep the previous installer assets available. Check the PR and Vercel for the deployed SHA, signed-out routes, radar progress and the worker after promotion.

## Agent v1.3.0 rollout

API #97 and web #70 precede agent #25 and the canonical origin fix #26. The deployed /connect page passed a Chrome rehearsal with a synthetic passkey session and the isolated Go API. Open overline-pilot.vercel.app directly for passkey and browser verification. The guide, compatibility scripts and dashboard downloads now use the signed manifest for all six targets. Preserve v1.2.1 code entry on old links. The API’s embedded Linux manual installer remains independently pinned. To revert the download change, restore the prior web pins and guide together. Keep /connect and migration 014 for existing downloads.

Rehearsed a passkey session with disposable TLS PostgreSQL, the Go API and a Go enrollment fixture in Chrome. Local browser verification and private code fallback each produced a sample. Denial added no server. All left developer keys empty. The fixture substitutes service startup. Native installation belongs to the agent matrix. Roll back download pins first and keep /connect available to released clients.

## Sprint 4.6 · Connect a machine

The installer opens `/connect#request=…`. Check the hostname and workspace before choosing **Connect machine**. Compatible desktops verify through a temporary loopback listener. Allow local network access only for setup you started. Use a private code on SSH, another device or when the browser blocks verification. Do not share the link, code or proof.

Wait for the first report in Infrastructure. Closing your browser or coding assistant leaves monitoring running. **Skip** takes you to the server list. **Connect AI assistant** opens AI & Integrations → MCP for a separate authorization. A skill supplies instructions only.

Verified the v1.3.0 release at 143cfb7, all nine files, signed checksums and a clean Go module download. Hosted Windows, Intel macOS and Linux each verified the browser exchange without manual fallback, installed the reporter, sent a sample, rejected duplicate setup and cleaned up. Physical UAC and Windows C-to-copy still need human confirmation.

## Browser enrollment · v1.2.1

[Agent #24](https://github.com/shady-labs/downbad-agent/pull/24) shipped at 8fd2cfa. PR and master each confirmed a default browser request and a real first report on clean Windows, Intel Mac and Linux runners using loopback approval. Verified all nine assets and clean module download. Web build, 46 tests and both themes at 320 and 1280 px passed. Physical UAC and customer device policy still depend on the host.

Agent v1.2.1 replaces the v1.2.0 download pins after signature and artifact verification. Keep the terminal visible and the code out of logs. The assistant must never control the approval page. Use the fallback link on headless hosts. The older manual Linux Docker endpoint remains unchanged. Revert instructions, pins and manifest fixtures together for rollback.

## Assistant approvals

Local typecheck, build, 46 tests and Chrome keyboard checks passed in both themes at 320 and 1280 px. Keep consent in src/lib/guides.mjs across the onboarding guide, index, full guide and standalone sections. Read-only diagnostics never authorize changes. Check the machine prompt before downloads and review visibility and notification changes separately. Roll back by reverting this guide change. No permissions changed. Verify native choices and chat fallback separately in the target client. Automated tests check the instructions, not the rendering in third-party clients.

## Native browser enrollment · agent v1.2.0

[Agent #23](https://github.com/shady-labs/downbad-agent/pull/23) uses the existing machine grant and migration 013. The shared prompt points to get-started.md. The guide and manual desktop installation commands use src/ui/shared/agent-release.json. Update only after verifying the release tag, signed SHA256SUMS and all assets. Verify the manifest against the separately distributed public key in tests/machine.test.mjs. Keep project setup separate. Only the user sees the terminal code and chooses the workspace.

Preserve the old helper URLs for compatibility. New onboarding launches the executable directly with enroll. Never advise weakening execution policy. The Linux binary carries its Docker installer. The API still serves the compatible v1.1.1 manual Linux installer. Its Go 1.25 module cannot import the agent's Go 1.26 module without a separate toolchain upgrade. Leave existing hosts alone. Revert web pins and guide together if needed.

Verified v1.2.0 at 7d2a740 against its tag, nine assets, Ed25519 signature, all digests and fresh Go module downloads. Windows under Restricted policy, macOS Intel and Linux passed hosted installation and reporting. The released Apple silicon binary reported to an isolated receiver. The web build, 46 tests and browser checks in both themes at 320 and 1280 px passed.

Check both live origins, the six native links, CLI-free machine approval, duplicate rejection and first report. The disposable browser test used the native Go exchange with synthetic host metrics. Hosted runners exercise real installs with a local receiver. User-specific UAC, Gatekeeper and organization policies remain device-specific.

## Collapsed sidebar

The desktop toggle now lives in the header of the workspace sidebar. Above 760px, the saved compact setting renders a 4.5rem icon rail. Narrow layouts keep labels and hide the toggle without changing the saved preference. Workspace switching and tools open in dialogs in compact mode. Keep demo and admin visit restrictions intact.

The layout and controls live in `src/ui/workspace/Workspace.tsx` and `src/ui/styles/workspace.css`. `ActivityFeed.tsx` shows only the number in compact mode, caps the visual count at 99+ and keeps the exact count in its accessible label.

Node 24 typecheck, production build and all 41 tests passed. Run `node scripts/check-assistants.mjs` with Playwright and external Chrome to check both themes, keyboard controls, pending approvals, horizontal overflow and resizing from 1280px to 320px and back. The screenshots use synthetic workspace data.

This is a web-only rollout. Verify the merged commit on Vercel and test collapse, reload and expand on both demo hosts. Restore the previous web deployment if needed. No API, migration or agent change is required.

## Sidebar approvals

The Approvals shortcut uses `#developers?approvals`. It focuses Pending proposals in Assistant activity. The workspace and newest activity page share one cancellable 30-second poll of the existing issuer-scoped activity endpoint. The API already returns all pending plans alongside the newest 25 events. Older pages retain their own cursors. The link hides on read failure, expiry and an empty queue. Decisions and key changes trigger a refresh. Cross-tab messages carry only the event type. Admin visits bypass this feed and the demo stays local.

The pilot now has reviewed approvals enabled. The server remains authoritative for scope, issuer, digest, expiry and the execution gate. This web change needs no new permission, migration, API or agent release. Restore the earlier web deployment to roll back the shortcut.

Node 24 typecheck, all 41 tests, build and external Chrome checks in both themes at 320px and 1280px passed. Reproduce with `scripts/check-assistants.mjs`. The disposable integration passed using a real Go CLI and API with TLS PostgreSQL and a virtual passkey. Verify that a proposal arrives on Monitors, that keyboard activation opens review without applying it, and that the count clears on decision. Verify deployed guides and the signed-out workspace boundary on both hosts. Use the PR for deployment evidence.

## Sprint 4.5 · Browser connections and CLI setup

- Deploy the compatible API with migration 012 before this UI. Web routes preserve the request UUID in the hash through sign-in and workspace changes. Only the initiating terminal receives the access credential. Codes never enter URLs, preferences or diagnostics. Browser grants are separate from long-lived developer keys. The gateway forwards optional workspace assertions on dashboard, REST and MCP requests, drops bearer-route session cookies and returns API correlation IDs.
- Developers now includes Connections and Assistant activity. Approvals are server-controlled and off by default. The API must authorize the granting user and verify the exact digest. Check changed, expired, cancelled and revoked plans with synthetic data before enabling anything. Keep the public directory launch deferred until naming is settled.
- The CLI tab checks the API's two fixed installer paths via anonymous HEAD. It offers a Go checkout fallback. Check that v1.1.0 matches the pinned installer during release. Update the setup examples in `src/ui/shared/cli.ts` and both version references when the pin changes. No frontend secrets or environment changes.
- Node 24 local verification covered the clean lockfile install, typecheck, 40 tests and build. Run the optional Chrome setup below, then `node scripts/check-assistants.mjs` for both themes, 320 and 1280 px, keyboard use, copy, denied consent, workspace switching, expiry, simulated proposal retries and cancellation. Use `SCREEN_DIR` with a temporary output directory. Samples never contact production.
- The separate integrated rehearsal used a disposable TLS PostgreSQL instance, the Go service, Express, the Go CLI and external Chrome with a virtual passkey. It verified CLI denial and approval, status, separate MCP authorization, proposal review, single application on replay, stale and expired rejection, cancellation and MCP revocation without losing CLI access. Proposal execution was enabled only on that isolated test instance.
- Check PR and master runs for current release state. Verify the deployed Vercel commit, signed-out boundaries, installer availability and /docs/cli.md on the web and pilot hosts. Roll back by restoring the previous frontend and disabling approvals in the API. Keep migrations in place.

## Sprint 4.4 · Dashboard access transitions

The browser retires the current view before workspace selection, sign-out or admin exit completes. Developer Explorer and MCP tests discard results on observed key changes. Request cancellation cannot undo a write the server has already accepted.

- Deploy the companion [API scope guard](https://github.com/shady-labs/downbad-infra/issues/22) before the dashboard. Verify a signed-out session and the pilot health endpoint after rollout. If needed, revert the frontend PR through a new branch. The API tolerates older clients that omit the header.
- Local checks used Node 24, all 35 tests and the production build. The optional browser rehearsal uses synthetic accounts, delayed responses, a revoked developer key and a disposable loopback receiver. Light and Graphite use widths of 390 and 1280 pixels. It checks keyboard actions, URL and browser storage hygiene and stale result suppression. Real passkeys and hosted authenticated accounts were outside this test.
- To reproduce in a disposable checkout with Chrome, run `npm ci --ignore-scripts`, `npm run build`, `npm install --no-save --package-lock=false --ignore-scripts playwright@1.61.1` and `node scripts/check-access.mjs`. Set `SCREEN_DIR` to an existing temporary directory for screenshots. Check current PR and production runs for rollout status.

## Sprint handoff

Follow [team updates](AGENTS.md#team-updates). Lead with the goal and one line per epic across repos. Flag decisions and blockers up front. Keep detailed verification and rollout evidence below the summary or in linked PRs.

Node 24 clean install, typecheck, 33 tests and production build passed. No UI behavior changed. Check the current PR and master runs for final results.

[Sprint epics](https://github.com/orgs/shady-labs/projects/1/views/1) · [All issues](https://github.com/orgs/shady-labs/projects/1/views/2) · [Delivery procedure](AGENTS.md#sprint-delivery)

The roadmap groups existing issues under cross-repository epics. The two performance epics belong to Sprint 5.5. Start with [Sprint 4.4](https://github.com/orgs/shady-labs/projects/1/views/3) for hardening and [Sprint 4.5](https://github.com/orgs/shady-labs/projects/1/views/4) for onboarding. The independent release decision in shady-labs/downbad-infra#25 gates browser authorization. Check live blockers before starting.

At each handoff record the sprint, epics, active PRs and owners, verified revisions, checks run or skipped, remaining dependencies and the next safe release step. This change only documents coordination. No sprint features or releases are included.

Check both themes, keyboard and phone layouts for changed screens. Verify scoped reads after workspace changes and use synthetic demo data. Confirm the preview SHA before merging and smoke-test the affected routes after an authorized deployment.

## Open naming decision

Review [the product comparison and launch questions](IDEAS.md#product-name-and-differentiation) before choosing a domain or publishing directory listings. DownBad at downbad.app is a separate monitoring product. Its MCP entry belongs to downbadapp. Use shady-labs links in our setup guides. No rename or migration has been approved.

## GitHub Actions

[GitHub Actions](.github/workflows/ci.yml) runs on pull requests to master, pushes to master and manual runs. The clean local Node 24 install, typecheck, 33 tests and production build passed. Verify the Vercel preview and production SHA. No UI, gateway or deployment changes. Check the current PR and master runs on GitHub. Branch protection remains unchanged.

## Roadmap discussion · Sprints 4.4–9.5

[IDEAS.md](IDEAS.md#proposed-roadmap) separates proposals from [shipped work](IDEAS.md#shipped). Start with [questions for the team](IDEAS.md#questions-for-the-team). Agree on the first customer use case, owner and release check before scheduling work. Sprint 4.4 covers internal safeguards before the proposed expansion of AI access in 4.5.

Documentation only. Verified the twelve sprint rows against their sections. Node 24 typecheck, all 33 tests and the production build passed. Preview and production verification are pending at PR creation. After merge, check the master links, Vercel SHA and pilot health. No migration, API, credential or runtime changes.

## Sprint 4 · Developers

Deploy after the companion API with migration 010. No router, passkey, worker or browser secret changes. The site proxies /mcp and /openapi.json. Test signed-out denial, docs, onboarding and the demo on both public domains. Restore the previous web deployment if necessary.

Node 24 build, typecheck and 33 tests passed. Standalone Chrome checked keyboard and copy actions, both themes, 320px to desktop, simulated key lifecycle, scoped requests against an isolated API, markers, diagnostic reports and demo isolation. No customer keys were used. Release verification pending at PR creation.

Keep MCP read-only. Browser-assisted CLI login needs local key entry. Recording deployments is manual or via a CI command. The setup demo is scripted. Skills live in [downbad-skills](https://github.com/shady-labs/downbad-skills). See [ideas](IDEAS.md) for follow-ups.

## Pixel bot loader

Page startup, workspace sections, admin, radar and history panels share `Loading`. The homepage shows one bot for the shared radar request. Keep server-rendered content and background refreshes visible. The build fingerprints the two-row sprite in `src/ui/assets/pixel-bot.png`. Each theme has ten 130 × 44 frames.

Node 24 typecheck, build and 26 tests passed. Standalone Chrome verified both themes, motion and reduced motion, simulated slow sessions and panel failures, mobile radar and keyboard demo controls. Web release pending at PR creation. Check the Vercel SHA, both domains, sprite delivery and health after merge. No API, migration or credential changes. Roll back by promoting the previous web deployment.

## Sprint 3.5 · Observability

[API PR #15](https://github.com/shady-labs/cockblock-api/pull/15) and migration 009 go first. Reuse shared/charts/Chart.tsx for graph inspection. Use the scoped analytics and history endpoints. The live inventory remains available immediately. Numeric server history accumulates after release. Demo data stays local. Status pages hydrate their server snapshot and request the published history every 30 seconds. A missing page clears the display and temporary refresh failures label the previous snapshot stale.

Node 24 typecheck, build and 24 tests passed. Chrome exercised radar, signed-in monitors and infrastructure, public pages and demo in Light and Graphite at 320, 390 and 1280px against isolated Go and PostgreSQL data. Checked keyboard, touch, viewport edges, native dialogs, range selection and style persistence. Web release pending at PR creation. Verify deployed SHA, assets, pilot status, radar and demo. Restore the previous web deployment if needed. No frontend credentials changed.

## Radar timeframes

[API PR #14](https://github.com/shady-labs/cockblock-api/pull/14) is live. The homepage, radar list and detail views open on Live. The hero and homepage rows share a selection and request. Use RadarChart.tsx for interaction and radarHistory.ts for sparse slot mapping. Blank history is expected for young monitors. Never backfill with live samples.

Node 24 build and 22 tests passed. Chrome checked all five ranges on all three views with real public results and 90 days of synthetic PostgreSQL data, both themes, keyboard, hover and touch from 320 to 1280px. Web production verification pending at PR creation. Check deployed commit, assets, health and controls on both public domains. No setup changes. Roll back with the previous Vercel web deployment.

## Live gateway and radar timing

[API PR #13](https://github.com/shady-labs/cockblock-api/pull/13) supplies serverTime and nextDue. The homepage shares one radar request across the hero and list. The hero selects the down-bad slug. Keep the outage exercise in /demo. Only new sample timestamps animate the latest stack with motion enabled. Radar gateway requests cancel on disconnect and return a complete bounded snapshot.

Node 24 build and 19 tests passed. Chrome checked desktop and phone layouts in Light and Graphite, keyboard navigation, a simulated 503, delayed data, recovery, empty responses and demo isolation. A local stream timeout prompted a gateway fix and a disconnect regression test. Verify the deployed SHA, health, live gateway and radar polling after merging. No configuration change. Restore the previous web deployment if necessary.

## Architecture cleanup

[API PR #12](https://github.com/shady-labs/cockblock-api/pull/12) goes first. Read the effective visibility field for monitor labels. Older responses retain the status checkbox fallback. Shared contracts, theme loading and polling live in `src/ui/shared`. The demo runs in strict TypeScript. Preserve the CSS import order in `styles/app.css`.

Node 24 typecheck, build and 16 tests passed. Headless Chrome with synthetic local Go and PostgreSQL data verified all four labels, theme persistence, keyboard dialog controls, radar, demo failure and recovery, and the four workspace sections at desktop and phone widths. No customer login used. At PR creation production checks are pending. Verify the web SHA, pilot routing, radar refresh and health after merge. No migration or configuration change.

## Agent workflow

[AGENTS.md](AGENTS.md) now documents React component placement, typed requests, theme conventions and the API boundary. Keep the shared workflow aligned with the companion repo. Node 24 typecheck, all 13 tests and the production build passed. This documentation change follows the normal PR and Vercel release path. No application, schema or credential changes.

## Live radar

[API PR #10](https://github.com/shady-labs/cockblock-api/pull/10) is live. The pilot has ten HTTPS monitors. The landing page, /radar and /radar/:slug use the public /v1/radar feed. The API controls the allowlist. Graphs show the latest 24 samples independently of the uptime selector. Uptime reflects recorded checks, including partial windows. Unobserved slots stay blank. Keep the brand lowercase and preserve legacy URL, cookie, storage and agent identifiers.

Node 24 build and 13 tests passed. Standalone Chrome verified the live feed in both themes at desktop and mobile sizes, keyboard range selection, theme toggling, detail navigation and a simulated 503. After the web merge verify pilot and direct web URLs, public feed, demo isolation and worker health. No credentials or migrations are needed.

Start with the [component map](README.md#repository-structure), [local setup](README.md#run-locally) and [release checklist](RELEASING.md). This is the public frontend. The original personal repository retains the combined history.

## Shared graphs

Follow the [PR #3 reference](https://github.com/shady-labs/cockblock/pull/3) and [current Graphite preview](docs/telemetry/graphite.png). Use `src/ui/shared/BlockGraph.tsx` for segmented plots. Infrastructure shows up to 24 samples by default with one ten-row stack per report. The newest stack retains its health color and uses motion to show updates. Keep Line mode, the time filters below the graphs and five-second polling.

Use `usageTone` for CPU, memory and disk with transitions at 70% and 90%. Network rates stay neutral until capacity is available. Monitor strips show categorical results. The homepage and sign-in illustrations use the same geometry. Public pages keep 90 UTC days, with blank days for missing checks and exact values on inspection.

Health colors are visual only. The demo seeds a past CPU burst so all three colors are visible. Node 24 build and 12 tests passed, including checks at both thresholds and for a failed latest day. Chrome checked the local demo, homepage outage, sign-in artwork and sample public pages in both themes, including mobile, reduced motion and keyboard/touch checks. Frontend only. Verify the production SHA, demo, public page and health after merge.

## Public status page rollout

The status page uses the existing published snapshot. No API, schema or routing changes. Active incidents show newest updates first and resolved timelines use native disclosures. Fragment links work while the incident remains in the feed. The UTC timestamp describes the snapshot, not the last successful probe. Refresh manually.

Node 24 typecheck, production build and all 11 tests passed. Headless Chrome verified both themes with sample data, incident links, disclosures, keyboard and touch chart controls, 320px layout and demo navigation. After merge confirm the production SHA, status HTML and JSON, then check pilot health. Track follow-ups in [IDEAS.md](IDEAS.md).

## Infrastructure · PR #6 deployed

Samples are evenly spaced. Repeated reads keep both views still. The visible console polls every five seconds. Agents normally report every 30 seconds. Demo reports are simulated.

Node 24 build and all nine tests passed. Local Chrome verified polling and three OS commands in Light and Graphite with simulated reports. Vercel served merge 4c6a5c9 and the pilot guide, demo, status page and health checks passed.

## Ownership and local setup

- React and TypeScript own the UI. Express serves the server-rendered public pages and checks admin and workspace visit access via the API before sending privileged HTML. Keep its gateway allowlist narrow and the direct Express import in `src/index.mjs` for Vercel detection.
- Zustand stores theme and sidebar preferences. Graphite is the dashboard default. Published pages use their own theme. Follow [SKILLS.md](SKILLS.md) for state ownership and build conventions.
- The [API repository](https://github.com/shady-labs/cockblock-api) owns authorization, PostgreSQL, monitoring, agents, webhooks and scheduled work. Use the Node API on port 4388 for the complete dashboard until Go has route parity. Trust the exact local web origin. The in-memory demo needs no API.
- Repeat the authenticated God Mode browser check when changing admin routes.

## Cross-platform agent installation

Infrastructure → Add server suggests an OS based on the browser. Choose the actual target machine. On the `windows-agent-service` branch Windows setup explains administrator consent and installs an automatic service for native host metrics and private checks. macOS uses Terminal and keeps optional Docker discovery. Linux keeps its Docker installer. Each command embeds a reversible, private enrollment payload. Never log it or include one in a screenshot.

The Windows installer pins `agent-v1.1.0` and its x64 and ARM64 checksums in `src/ui/workspace/installation.ts`. macOS keeps its `agent-v1.0.0` pins. The staged Windows x64 build started as a service, sent a valid metrics report to a loopback receiver and uninstalled successfully. Boot and sign-out checks are follow-up work. Publish both matching Windows assets to GitHub before deploying this web change. Type checking, the production bundle and all 12 web tests passed. The generated command parsed in PowerShell and rejected a non-administrator shell before downloading.

## Shipping changes

Follow the [pull request workflow](README.md#pull-request-workflow) for every change, including docs. Branch from current `master`, update this handoff before each push and open a PR targeting `master`. Direct pushes, force pushes and deletion of `master` are blocked even for admins. No reviewer approval is required. Run local checks and inspect the Vercel preview before merging.

Check the preview at /demo. After merge, verify the production homepage and demo through the pilot hostname. Confirm the live deployment matches the merge commit. GitHub deletes eligible same-repository source branches automatically. After merge, switch to `master`, pull with `--ff-only` and prune stale remote references with `git fetch --prune`.

GitHub Actions is available again. Vercel builds exclude the full test suite. Keep credentials out of previews. Without an isolated API origin, preview API and privileged pages return 503.

## Native Git deployments

Vercel builds merges into `master` for production in `team-shady/cockblock`. Other branches get preview URLs.

## Live pilot routing

Use [overline-pilot.vercel.app](https://overline-pilot.vercel.app) for sign-in, agents, webhooks and public links. The personal Vercel project now serves only routing rules. It sends API, auth, installer, heartbeat, health and internal requests directly to the team API and other requests to the team web project. Merges into either repository’s `master` affect the live pilot.

The existing Supabase database and the single 30-second Cron job are unchanged. Cron still posts to the pilot's /internal/tick. Keep the original pilot origin for passkeys. The restricted database connection, CA and worker token are configured on the production API. Never put them in previews. After a release check /health for both services online, /app, /demo, /status/pilot and /install.sh. Verify the worker heartbeat advances.

For a service regression restore its previous working team deployment. For a routing failure promote the last compatible combined deployment from the personal project's history after checking schema compatibility. Keep one scheduler. The router source is in [the web repository](https://github.com/shady-labs/cockblock/blob/master/deploy/pilot/config.json). To rebuild it, copy only that file to .vercel/output/config.json in an empty directory linked to the personal pilot, set .vercel/output/builds.json to `{"target":"production"}`, stage with `vercel deploy --prebuilt --prod --skip-domain`, test the candidate, then promote it. No router deployment is needed for normal releases.

## Sign-in on deployment aliases

Set OVERLINE_APP_ORIGIN on the production frontend to the same public origin used by the API for passkeys. Direct /admin links send signed-out users to the canonical /app?admin-login URL. Direct /app links switch to that origin before starting a session. Keep demos and local development independent. Verify the redirect from both hosts and check that the passkey challenge uses the pilot hostname. Keep API origin validation enabled.
