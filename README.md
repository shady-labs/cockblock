# Overline web

The web application for Overline monitoring, incidents, private infrastructure and public status pages. This public repository owns the UI, browser clients, public status rendering and same-origin gateway. The [API and Linux agent](https://github.com/shady-labs/cockblock-api) run separately.

## Run locally

Use Node.js 24. No database, cloud account or secrets are required for the homepage or demo.

```sh
npm ci --ignore-scripts
npm test
npm run build
npm start
```

Visit [the homepage](http://localhost:3000/), [interactive demo](http://localhost:3000/demo), [docs](http://localhost:3000/docs) or [changelog](http://localhost:3000/changelog). Demo changes reset on reload.

For real sessions start the API with PostgreSQL on port 4388. Open [the dashboard](http://localhost:3000/app). Set `OVERLINE_API_ORIGIN` on the web server to override the default `http://127.0.0.1:4388`. When using a local file, copy `.env.example` to `.env.local` and run `node --env-file=.env.local src/index.mjs`. Configure the API to trust the exact browser origin. Never place credentials in the API origin or browser bundle.

## Repository structure

```text
cockblock/
├── src/
│   ├── index.mjs                    # Express web entry point
│   ├── site.mjs                     # Page routes and admin access checks
│   ├── lib/
│   │   └── gateway.mjs              # Same-origin requests to the API
│   ├── client/
│   │   ├── app.mjs                  # Dashboard events and navigation
│   │   ├── appearance.js            # Theme selection
│   │   ├── assets/                  # Logo and Geist Mono font
│   │   ├── components/              # Charts, dialogs, controls, navigation and tables
│   │   ├── features/                # Feature views and forms
│   │   │   ├── admin.mjs            # God Mode
│   │   │   ├── alerts.mjs
│   │   │   ├── auth.mjs
│   │   │   ├── incidents.mjs
│   │   │   ├── infrastructure.mjs   # Agent setup and server metrics
│   │   │   ├── monitors.mjs
│   │   │   ├── settings.mjs
│   │   │   └── status-pages.mjs
│   │   ├── lib/                     # Browser API client and session state
│   │   ├── pages/                   # Dashboard, landing page, demo and status history
│   │   └── styles/                  # Shared CSS and Light and Graphite themes
│   └── pages/                       # HTML templates, docs and changelog
│       ├── help.mjs                 # Documentation and changelog layout
│       └── status.mjs               # Public status page renderer
├── deploy/pilot/config.json         # Stable pilot hostname routing rules
├── scripts/                         # Asset build and release checks
├── tests/                           # Demo, gateway and rendering tests
├── .github/
│   └── workflows/
│       └── overline.yml             # Branch checks and optional production release
├── .env.example                     # Local configuration template
└── HANDOFF.md                       # Project state and next steps
```

The server checks the API before sending admin or workspace visit HTML. Only the API grants access. Browser requests use relative paths so passkeys and cookies remain on the web origin. Public HTML uses the API’s published status snapshot. The compact JSON feed remains at `/status/{slug}/data`.

## Use Overline

### Publish a standalone status page

1. Sign in or create a workspace with a passkey. Open **Status Pages**.
2. Add a component, such as **Dashboard** or **Payments**, and set it to Operational, Degraded, Down, or Under maintenance.
3. Publish the page in **Page settings**. Its HTML is at `/status/<workspace>` and its JSON feed is at `/status/<workspace>/data`.
4. Use **Post incident** for an outage or maintenance notice. Choose an affected component or make the notice page-wide. Use **Details** to post follow-up updates and resolve the incident. A component’s manually set status and the incident’s lifecycle are managed separately.

Deleting a manual component removes it from the page and keeps past incident updates in the history.

### Add monitoring or connect it to a page

- For an **HTTP** monitor, enter the URL to check. Overline sends a GET and expects a 2xx response. For **TCP**, enter `host:port`.
- For a **heartbeat** monitor, save its private URL when you create it. Send a POST to that URL after every successful scheduled job. The interval and grace period determine when a heartbeat is missed.
- Add a webhook in **Alerts** for outage, recovery, or both. Test it from the dashboard and inspect **Recent deliveries**. Webhook receivers can deduplicate using the `X-Overline-Delivery` header.
- Enable **Show on the public status page** on a monitor to add it alongside manual components. Its state follows the checks, and its automatic incidents follow the worker’s outage and recovery transitions.

Published monitors show uptime based on completed check samples over the last 90 days. The public charts show today and the previous 89 UTC calendar days. Hover, tap, or use the arrow keys to inspect a day. Gaps indicate no completed checks. The line uses a square-root scale for downtime to make brief interruptions visible. The overall percentage uses the rolling 90-day sample count. Available API settings also include probe timeout and a slow-response threshold. Checks that fail count against uptime even before the incident threshold is reached.


## Project guides

[Contributing](CONTRIBUTING.md) · [Deployment](RELEASING.md) · [Handoff](HANDOFF.md) · [Security](SECURITY.md) · [MIT](LICENSE) · [Geist Mono license](src/client/assets/geist-mono-LICENSE.txt)
