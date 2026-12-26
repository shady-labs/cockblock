# down bad web

## Sprint 4.9 · Connect & monitor

For server health plus uptime, choose **Both** on the enrollment page. Enter a public URL or TCP host:port you control if the installer hasn't supplied it. Review the hostname, workspace and endpoint, then press **Connect & monitor** once. The browser can close after approval. Keep the installer running. Once the server reports, down bad links a matching active private monitor or creates and links a new one. Check the timestamp of the uptime result separately.

For a server already reporting, choose **Infrastructure → server → Add uptime coverage → Add & link**. Repeating this for the same active private endpoint reuses the existing check. Resolve paused, public, ambiguous matches or quota problems in Monitors. Setup adds no public listing, assistant access or notification rules. Existing workspace alerts may apply.

[Approval and result screens](docs/connect-monitor) · [Setup guide](https://cockblock.vercel.app/get-started.md)

## What are you monitoring?

Choose **Add monitoring** in the sidebar. A monitor checks a URL, port or heartbeat. Infrastructure shows what is happening inside a machine. For manual linking, open **Linked monitors** on the server. A single check can serve several hosts. Unlinking preserves both histories.

For a cloud VM, use a trusted session on that instance. You can identify it yourself or load a filtered list from the AWS, Google Cloud or Azure CLI. The picker works in memory. It never connects to your cloud account. Verify the account, region, hostname and OS yourself. Server enrollment asks for a new account or a returning passkey, then resumes your request. No MCP connection is needed.

See [setup help](https://cockblock.vercel.app/docs#servers) and [screen examples](docs/unified). The server panel shows latency and status. The monitor panel shows the latest reported CPU and RAM. Where recent history permits, compare a failed check or incident with a host reading within 60 seconds. Timing alone cannot establish cause.

## Sprint 4.7 · Start with one task

[Delivery board](https://github.com/orgs/shady-labs/projects/1/views/9) · [Roadmap](IDEAS.md#sprint-47--product-quality-and-reliability) · [Explore the demo](https://cockblock.vercel.app/demo)

Choose a website, a machine or a status page when you create a workspace. You can skip setup. Each path works independently.

- **Monitor a website.** Enter a public URL. The display name is optional. Open Customize to change timing or visibility. Select the monitor name for history, deployment markers and alerts. A stale result means the last check is older than the configured interval plus 90 seconds. Editing a name keeps history. Changing the target requires consent to clear checks and is blocked during an automatic outage. Create a separate monitor to keep both histories.
- **Connect a machine.** Choose Set up with AI or Install manually on the target host. Keep private checks local. A current CPU sample does not establish that Docker inventory is complete. Look at the observation time and limit. If setup stops, inspect the existing server before retrying. Only an expired, unused enrollment can be cleared. An active machine never needs to be replaced for a missing first report.
- **Share status.** Add a manual component, preview and publish. Select incident impact separately from investigation progress. On a published page everyone with its link can read the update. Page-wide incidents can coexist with passing individual checks.
- **Test a webhook.** Open Alerts, save a rule and select Send test. Check the matching delivery time, result and details. Demo deliveries are simulated. Turning a rule off cancels outstanding automatic retries. Already dispatched requests can still arrive.
- **Protect access.** In Workspace & account → Passkeys, verify an existing passkey and add another. Test it before retiring the original. Sign in on the same domain. There is no password or email reset.
- **Connect an assistant if useful.** Integrations groups Assistants, API & CLI, Connections and Activity. Monitoring continues without an assistant. Browser authorization is a separate decision.

[Light dashboard](docs/sprint47/monitors-light-1366.png) · [Graphite dashboard](docs/sprint47/monitors-graphite-1366.png) · [Light phone](docs/sprint47/infrastructure-light-390.png) · [Graphite phone](docs/sprint47/infrastructure-graphite-390.png)

## Manage agent updates

Open **Infrastructure → select a machine → Agent updates**. New installations from v1.4.0 schedule signed stable updates by default. Older installations keep reporting until you choose to upgrade. Run the **Enable updates** command once on the existing host as Windows Administrator, the signed-in macOS user or the Linux Docker owner. Keep the agent running. There is no new server, token or enrollment code.

Check the version, last check and update result. Choose **Check for updates** to queue a check for the local helper. Pin a stable version or set a daily UTC window of at least five minutes. To install on demand, turn off automatic updates and save. Scheduled checks continue. Reopen the panel and run the manual command on the host. This applies the saved target immediately. [Setup and troubleshooting](https://cockblock.vercel.app/docs#servers)

To skip scheduling at installation set `DOWNBAD_AUTO_UPDATE=0` for the installer, on the receiving shell for piped Linux setup. On Windows, the updater runs as SYSTEM and the reporter runs as Local Service. Linux Docker shell setup needs OpenSSL 3 to verify the updater. Use the original Docker operator, an owner-controlled home and a user systemd session or active cron. For native Linux only use the root-owned `/opt/downbad-agent/overline-agent` in mode `0755` managed by `downbad-agent.service`.

Before removing a managed Linux reporter, disable its schedule. For Docker run `"$HOME/.overline/updates/updater" updates disable` as the Docker owner. For native systemd run `/opt/downbad-agent/updates/updater updates disable linux` as root. Confirm success before uninstalling.

[Light desktop](docs/agent/lifecycle-settings-light-1366.png) · [Light mobile](docs/agent/lifecycle-settings-light-390.png) · [Graphite desktop](docs/agent/lifecycle-settings-graphite-1366.png) · [Graphite mobile](docs/agent/lifecycle-settings-graphite-390.png)

## Sprint 4.6 · Connect a machine

The installer opens `/connect#request=…`. Check the hostname and workspace before choosing **Connect machine**. Compatible desktops verify through a temporary loopback listener. Allow local network access only for setup you started. Use a private code on SSH, another device or when the browser blocks verification. Do not share the link, code or proof.

Wait for the first report in Infrastructure. Closing your browser or coding assistant leaves monitoring running. **Skip** takes you to the server list. **Connect AI assistant** opens Integrations → Assistants for a separate authorization. A skill supplies instructions only.

[v1.4.0 downloads](https://github.com/shady-labs/downbad-agent/releases/tag/v1.4.0) · [Review a machine](docs/developers/connect-light.png) · [First report](docs/developers/connect-graphite.png)

Existing agents keep running. Earlier installers still require a private code.

## Assistant approvals

Assistants should offer native Approve and Decline choices when supported and ask in chat otherwise. Users still handle OS and browser approvals.

[Light setup](docs/developers/assistant-approval-light.png) · [Graphite setup](docs/developers/assistant-approval-graphite.png)

## Workspace sidebar

On desktop, use the button next to the down bad logo to collapse the sidebar. Hover over an icon for its label. Select the workspace initial to switch workspaces, the lightning bolt for quick actions or the sliders for workspace tools. The yellow number opens pending approvals. Use the button below the logo to expand the sidebar again.

The dashboard remembers your preference in this browser. At 760 pixels wide or less, navigation labels stay visible.

[Light preview](docs/developers/sidebar-light.png) · [Graphite preview](docs/developers/sidebar-graphite.png)

## Connect the CLI or an assistant

1. Open [Integrations](https://cockblock.vercel.app/app#developers) → API & CLI → CLI. Select macOS / Linux or Windows. The dashboard checks for the signed release and offers a manual Go build if unavailable. Verify with `downbad version`. See the [installation guide](https://cockblock.vercel.app/docs#cli).
2. Run `downbad login` for CLI reads or `downbad login --mcp` for a separate local assistant connection. Choose a workspace and review the environment, permissions and expiry before entering the code from your own terminal. Never use a code supplied by someone else. Run `downbad status --json` for CLI access or configure a local MCP client to launch `downbad mcp`.
3. Check **Connections** for one-hour grants. Revoke there to invalidate a grant. Check **Activity** for recent MCP calls and outcomes. If an operator enables approvals, a client with proposal access can request a change. Only the granting user can review and approve that exact proposal before expiry.

The **Approvals** shortcut appears in the sidebar when you have proposals waiting in this workspace. Its yellow count updates every 30 seconds while the dashboard is visible. Open it to jump to [pending reviews](https://overline-pilot.vercel.app/app#developers?approvals). Check the current and proposed values, then choose **Cancel proposal** or **Approve and apply**. Opening the shortcut never changes a resource.

[Light sidebar](docs/developers/approvals-light.png) · [Graphite sidebar](docs/developers/approvals-graphite.png)

[Light consent](docs/developers/consent-light.png) · [Graphite consent](docs/developers/consent-graphite.png) · [Light proposal](docs/developers/proposal-light.png) · [Graphite proposal](docs/developers/proposal-graphite.png)

## Switching access

Changing workspace, signing out or exiting an admin visit retires the old dashboard and cancels its requests. A denied session clears the view. Select **Reopen dashboard** to check access again. If a developer key is denied, check its scope and expiry in Integrations before retrying. Replacing a key requires updating the tool that uses it.

Dashboard calls under `/app/api/` send the expected workspace slug in `X-Downbad-Workspace`. The API checks it against the signed-in session. That header cannot authorize access. Browsers that support BroadcastChannel also notify same-origin tabs of session or key changes without sending credentials. Changes on another device are detected on the next applicable request or developer overview refresh.

## Working on a sprint

Ask your agent for the sprint goal and epic summaries. Ask for a breakdown of any epic when you need its tasks. See [team updates](AGENTS.md#team-updates).

[Sprint epics](https://github.com/orgs/shady-labs/projects/1/views/1) · [All issues](https://github.com/orgs/shady-labs/projects/1/views/2)

Choose an epic for a coordinated release or pick an unblocked child issue to contribute independently. Follow the [sprint delivery procedure](AGENTS.md#sprint-delivery) and link your PR to the relevant issues across repositories.

See [our product comparison and naming discussion](IDEAS.md#product-name-and-differentiation) before proposing a domain or AI directory listing.

## Continuous integration

[GitHub Actions](.github/workflows/ci.yml) runs on pull requests to master, pushes to master and manual runs. Node 24 installs the lockfile with lifecycle scripts disabled, typechecks the UI, runs the Node tests and builds the production assets. Vercel handles previews and production independently.

Browse the [proposed roadmap](IDEAS.md#proposed-roadmap) and [questions for the team](IDEAS.md#questions-for-the-team). To suggest a change, describe the customer problem, a trade-off and how we could test the idea.

## Sprint 4 · Developers

[Try the interactive example](https://cockblock.vercel.app/#ai) · [Open Integrations in the demo](https://cockblock.vercel.app/demo#developers) · [Setup guide](https://cockblock.vercel.app/get-started.md)

### Monitor this machine

Give your assistant on the target computer one prompt.

> Monitor this machine using https://cockblock.vercel.app/get-started.md

The native download links and hashes come from the same [signed release](https://github.com/shady-labs/downbad-agent/releases/tag/v1.4.0). The compatibility helper at `/enroll.sh` also checks that release’s Linux installer before requesting access. When rotating versions, update the two enrollment scripts and the signed manifest fixtures alongside the native pins. The manual Linux setup command continues to use the API’s reviewed installer. Pre-v1.4.0 installations need the one-time enable command.

The prompt stays readable while the buttons load. The assistant should confirm the intended host, match OS and CPU to one of the six [agent downloads](https://github.com/shady-labs/downbad-agent/releases/tag/v1.4.0), check its SHA-256 against the published guide and get permission before running the executable with the single argument `enroll`. Leave the OS and browser prompts to the person installing.

- Windows runs the EXE directly as Administrator. No PowerShell script or execution policy change is needed.
- macOS runs the executable as the signed-in desktop user and registers a LaunchAgent.
- Linux uses the native executable to enroll and the embedded installer to start the Docker reporter. Install curl and local Docker first.

The project signs the checksum manifest. The executables do not carry Microsoft or Apple certificates. Respect local application policies.

Sign in at https://overline-pilot.vercel.app/connect and choose **Connect machine** within five minutes. A background launch can complete without terminal interaction. If you need a code or private link and have no console, cancel, check Infrastructure and rerun in a private terminal. On Windows press C to copy the fallback code. Never paste it into chat. Use Add server for custom checks or Docker discovery.

[Light preview](docs/developers/machine-light.png) · [Graphite preview](docs/developers/machine-graphite.png)

### Connect developer tools

Create a named, expiring key in Integrations → API & CLI → API keys. Start with just the read scope you need. Copy the client configuration for Codex, Claude Code or Cursor, supply `DOWNBAD_TOKEN` privately and test discovery. Review activity, revoke keys and explore REST reads in the same section. The demo uses simulated data and never contacts a workspace.

- [Markdown docs](https://cockblock.vercel.app/docs.md), [index](https://cockblock.vercel.app/llms.txt), [full bundle](https://cockblock.vercel.app/llms-full.txt), [OpenAPI](https://cockblock.vercel.app/openapi.json), [CLI](https://github.com/shady-labs/cockblock-api/blob/master/docs/cli.md) and [agent skills](https://github.com/shady-labs/downbad-skills).
- Copy for AI exports selected observations from monitors, incidents and servers. Review before sharing. Recorded deployment markers help compare latency around workspace releases. Missing data stays missing.
- Preview [Light](docs/developers/light.png), [Graphite](docs/developers/graphite.png) and the [onboarding example](docs/developers/setup-graphite.png).

## Loading states

Use `Loading` from [shared components](src/ui/shared/components.tsx) for page startup. For a section, use `<Loading inline label="Loading monitors…" />` while waiting for the first response. Keep existing data visible during background refreshes.

The [pixel bot](src/ui/styles/app/loader.css) appears after 300 ms. It uses a static frame when the browser requests reduced motion. The status text names the pending task for screen readers. Preview [Light](docs/loader/light.png) and [Graphite](docs/loader/graphite.png).

See [AGENTS.md](AGENTS.md) for React component placement, typed requests, theme conventions and the API boundary, local checks and the shared PR workflow.

[Open down bad radar](https://overline-pilot.vercel.app/radar) to compare real endpoint observations. The homepage shows four monitors, /radar shows the full selection and /radar/github opens one history. The hero uses the real down bad gateway. Live starts with the latest 24 individual checks and 24h uptime. The hero and homepage list share a timeframe. Radar and each service page also default to Live.

| Range | Columns | Each column |
| --- | ---: | --- |
| Live | 24 | One check |
| 24h | 24 | One hour |
| 7d | 28 | Six hours |
| 30d | 30 | One day |
| 90d | 90 | One day |

Historical columns show mean measured latency, colored by the worst result. A timeout without measured latency still affects uptime. Blank slots have no checks. Hover, tap or focus a graph and use arrow keys to inspect local times, latency, uptime and check count. The latest reading stays visible. [Light example](docs/ranges/light.png) · [Graphite example](docs/ranges/graphite.png) use synthetic history.

The browser shares one `/v1/radar` request every ten seconds while visible. The on-screen clock updates locally every second. Due times use the API clock and the scheduled slot. A due check can wait for the next 30-second worker tick. A failed refresh keeps the last snapshot labeled. An empty feed never substitutes demo data. [Light](docs/live/light.png) · [Graphite](docs/live/graphite.png). Configure the companion API for live results. Keep /demo isolated with simulated data.

Monitors show where a check is visible. Only selected pilot checks can appear on public radar. Removing one from the status page can leave it on radar. Pause it to stop radar updates. [Graphite example](docs/visibility/graphite.png) · [Light example](docs/visibility/light.png)

[Graphite preview](docs/radar/graphite.png) · [Light mobile preview](docs/radar/light.png)

For machine reports, the same-origin gateway forwards the optional `Downbad-Agent` build header only on `POST /v1/agent/report`. The API verifies the host token separately. Existing installations can keep sending reports without the header.

The web application for down bad monitoring, incidents, private infrastructure and public status pages. This public repository owns the UI, browser clients, public status rendering and same-origin gateway. The [API and monitoring agent](https://github.com/shady-labs/cockblock-api) run separately.

[Hosted pilot](https://overline-pilot.vercel.app/) · [Try the demo](https://overline-pilot.vercel.app/demo) · [User guide](https://overline-pilot.vercel.app/docs)

## Run locally

Use Node.js 24. No database, cloud account or secrets are required for the homepage or demo.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm start
```

Visit [the homepage](http://localhost:3000/), [interactive demo](http://localhost:3000/demo), [docs](http://localhost:3000/docs) or [changelog](http://localhost:3000/changelog). Demo changes reset on reload.

For real sessions start the API with PostgreSQL on port 4388. Open [the dashboard](http://localhost:3000/app). Set `OVERLINE_API_ORIGIN` on the web server to override the default `http://127.0.0.1:4388`. When using a local file, copy `.env.example` to `.env.local` and run `npm run build` followed by `node --env-file=.env.local src/index.mjs`. Configure the API to trust the exact browser origin. Never place credentials in the API origin or browser bundle.

## Infrastructure console

In **Infrastructure → Add server**, choose Install manually and select the target OS. On Windows, run PowerShell as Administrator to install the **down bad Agent** service. It starts at boot and continues after sign-out. On macOS, use Terminal to install the per-user agent, which starts at sign-in. Both desktop commands verify their [release assets](https://github.com/shady-labs/downbad-agent/releases). Linux uses a shell with curl and Docker. Keep each one-time command private. The in-app **Infrastructure** docs explain data collection, Windows Services, Event Viewer and removal.

[Light setup preview](docs/agent/light.png) · [Graphite setup preview](docs/agent/graphite.png)

Select a server from the tabs or mobile picker in **Infrastructure**. The visible dashboard checks for new agent reports every five seconds. The agent normally sends one report every 30 seconds. The default **Blocks** view shows up to 24 reports, one stack per report. Each stack keeps its health color, including the newest reading. Hover to inspect the timestamp and value. Choose **Line** to connect adjacent readings. The browser remembers this preference. Network in and Network out are separate charts. Choose Live, 1m, 5m, 10m, 15m, 1h, 6h, 24h, 7d, 30d or 90d. Historical buckets show means and peak severity, including the partial current interval. Hover, tap or focus and use arrow keys to inspect values. Numeric history starts when the upgraded API receives reports. The agent needs no changes.

**Monitors → select a monitor** shows up to 24 live checks or 1h, 6h, 24h, 7d, 30d and 90d of historical results. Review passing and failed counts, uptime, minimum, maximum, average, P95 and P99 latency. Missing latency is excluded from timing statistics. Recent check details remain visible. The demo calculates from its own short simulated history.

[Light example](docs/observability/light.png) · [Graphite example](docs/observability/graphite.png) · [Monitor details](docs/observability/monitor.png)

CPU, memory and disk appear yellow below 70%, purple from 70% to under 90%, and coral from 90% up. These visual thresholds leave alert settings unchanged. Network traffic stays gray because the agent reports throughput without a capacity limit.

Monitor checks use yellow for healthy, purple for degraded and coral for failed. Public page colors reflect the worst observed result. Intervals without checks stay blank.

[Light graphs](docs/telemetry/light.png) · [Graphite graphs](docs/telemetry/graphite.png)

Expand **Docker** or **Private checks** to inspect the latest report. The demo simulates incoming samples. A real workspace displays data from its agents.

## Repository structure

| Path | Responsibility |
| --- | --- |
| `src/lib/guides.mjs` | Markdown generated from the React documentation and agent onboarding |
| `src/ui/workspace` | Developers, diagnostics, deployment markers, Passkey entry, workspace layout, feature screens, and isolated strict TypeScript demo in `demo-model.ts` |
| `src/ui/admin` | Platform administration and audited workspace visits |
| `src/ui/pages` | Homepage, radar, docs, changelog and public status React pages |
| `src/ui/shared` | `contracts.ts`, `http.ts`, cancellable polling in `useResource.ts`, primitives, `theme.ts` and preferences |
| `src/ui/styles` and `src/ui/assets` | Ordered `app.css` imports, workspace CSS, theme tokens, brand, and font source |
| `src/ui/main.tsx` and `src/ui/render.tsx` | Browser route entry and React server rendering |
| `src/site.mjs` and `src/lib/gateway.mjs` | Express routes and same-origin API forwarding |
| `deploy/pilot/config.json` | Stable pilot hostname routing rules |

Read [SKILLS.md](SKILLS.md) for rendering, state, build, and verification conventions. The build generates browser assets in `public/assets` and the server renderer in `dist`.

The server checks the API before sending admin or workspace visit HTML. Only the API grants access. Browser requests use relative paths so passkeys and cookies remain on the web origin. Public HTML uses the API’s published status snapshot. The compact JSON feed remains at `/status/{slug}/data`.

## Use down bad

### Publish a standalone status page

1. Sign in or create a workspace with a passkey. Open **Status Pages**.
2. Add a component, such as **Dashboard** or **Payments**, and set it to Operational, Degraded, Down, or Under maintenance.
3. Publish the page in **Page settings**. Its HTML is at `/status/<workspace>` and its JSON feed is at `/status/<workspace>/data`.
4. Use **Post incident** for an outage or maintenance notice. Choose an affected component or make the notice page-wide. Use **Details** to post follow-up updates and resolve the incident. A component’s manually set status and the incident’s lifecycle are managed separately.

Visitors see active incidents first. Select an incident title to share its URL while it remains in the published snapshot. Expand resolved incidents for the full timeline. Refresh for the latest UTC snapshot.

[Light preview](docs/status/light.png) · [Graphite preview](docs/status/graphite.png)

Deleting a manual component removes it from the page and keeps past incident updates in the history.

### Add monitoring or connect it to a page

- For an **HTTP** monitor, enter the URL to check. down bad sends a GET and expects a 2xx response. For **TCP**, enter `host:port`.
- For a **heartbeat** monitor, save its private URL when you create it. Send a POST to that URL after every successful scheduled job. The interval and grace period determine when a heartbeat is missed.
- Add a webhook in **Alerts** for outage, recovery, or both. Test it from the dashboard and inspect **Recent deliveries**. Webhook receivers can deduplicate using the `X-Overline-Delivery` header.
- Enable **Show on the public status page** on a monitor to add it alongside manual components. Its state follows the checks, and its automatic incidents follow the worker’s outage and recovery transitions.

Published monitor charts default to 90 days. Choose 24h, 7d, 30d or 90d to inspect rolling hourly, six-hour or daily intervals in UTC. The overall percentage counts passing checks across the selected window. Shorter stacks show interruptions. Hover, tap or use the arrow keys for exact values. Manual components have no synthetic history. Visible pages refresh every 30 seconds and flag a stale snapshot on refresh failure.


## Pull request workflow

GitHub protects `master` for everyone, including admins. Direct pushes, force pushes and deletion of `master` are blocked.

1. Start a short-lived branch from the latest `master`. Use a fork if you lack write access.
2. Run the [local checks](CONTRIBUTING.md), update [HANDOFF.md](HANDOFF.md) before each push and push your branch.
3. Open a pull request into `master`. Describe how you tested the change and review the Vercel preview. A contributor with merge access can merge their own PR without a second approval.
4. Merge on GitHub and verify the [production release](RELEASING.md). GitHub automatically deletes eligible source branches in this repository after merge. Forks control their own cleanup.

Vercel builds branch previews and publishes successful `master` builds to production. Run the full test suite locally and include the results in your PR. Use `/demo` for preview checks without an API.

## Project guides

[Product ideas](IDEAS.md) · [Contributing](CONTRIBUTING.md) · [Deployment](RELEASING.md) · [Handoff](HANDOFF.md) · [Security](SECURITY.md) · [MIT](LICENSE) · [Geist Mono license](src/ui/assets/geist-mono-LICENSE.txt)
