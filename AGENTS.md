# down bad web

Keep machine setup separate from assistant authorization. Test /connect, login, local verification, code fallback, denial, progress, first report and optional MCP links. Never log a grant, code, proof or URL fragment. Preserve legacy #developers links and match downloads to the signed agent release.

## Product conventions

For combined enrollment, always show the exact host, endpoint and workspace before one Connect & monitor decision. Preserve server-only enrollment. Keep an installer proposal immutable. Never infer an endpoint from a hostname or issue a second monitor write from the approval page. Treat host reporting, linking and uptime as distinct outcomes. Cover denial, expired grants, stale selections, interrupted setup and both themes. Use `node scripts/check-coverage.mjs` after a build, plus `node scripts/check-unified.mjs --both` only against disposable local services. Verify all signed assets before enabling new agent capabilities in guides.

Keep the goal explicit. Ask for missing target and coverage before inspecting a machine. Preserve approval through sign-up and sign-in. Keep remote OS selection explicit. Never send cloud inventory to storage, commands, assistants or APIs. Require a first report before calling a server monitored. Keep links scoped to the dashboard and revalidate both records and the current monitor target. After a build run `scripts/check-targets.mjs` and `scripts/check-links.mjs` with Node, Playwright and Chrome. Run `scripts/check-unified.mjs` only with disposable local services.

Use lowercase **down bad** and **radar** in customer copy. Keep the dotted background in Light and Graphite. Start with the customer task, make the next action clear and disclose optional settings on demand. Keep legacy integration hashes. Distinguish page refresh, last observation and partial coverage. Never use a fallback selection for destructive operations. Test changing workspaces, missing targets and a reordered list while dialogs are open.

Keep lifecycle settings on the dashboard session. Preserve the build header only on agent reports. Never interpolate host data, credentials or arbitrary URLs into update commands. Validate the release and signed manifest before rotating pins. Run `node scripts/check-updates.mjs` with Playwright and external Chrome for policy changes, including old agents, simulation, stale targets and both themes.

## Team updates

- For roadmap questions, lead with the next relevant sprint and its goal. For sprint plans, progress reports and handoffs, summarize each relevant epic once across repositories. Use a short line with the epic link, current outcome or status, and next action. Surface blockers, decisions and failed or skipped checks even in a brief update.
- Read the underlying issues, dependencies and PRs before reporting progress. Keep the full checklist in GitHub. Skip issue-by-issue lists, IDs and per-repository recaps by default. If live status is unavailable, say what you could verify.
- Expand only the requested epic when someone asks for a breakdown. For a blocker, assignment or decision, link just the affected tasks and explain what needs attention. Answer a direct issue question directly. Give a full list when explicitly requested.
- Keep issue references, acceptance evidence and rollout details in PRs and tracking records. Summarizing the work never changes its scope or verification requirements.

Example update for a hypothetical sprint

> **Release safeguards** — Revocation tests passed across all four repos. An independent reviewer still needs to sign off before browser authorization can ship.

## Sprint delivery

[Sprint epics](https://github.com/orgs/shady-labs/projects/1/views/1) · [All issues](https://github.com/orgs/shady-labs/projects/1/views/2)

1. For a sprint request, filter both views by the Sprint field (for example `sprint:4.5`). Read every epic, its native sub-issues across repositories, acceptance criteria, blocking links and open PRs. Match milestones by title because numbers differ by repository. Flag missing cards or mismatched scope. Leave Later work unscheduled. A single issue request stays scoped to that issue.
2. Track outcomes, owners, release order and blockers in the delivery plan. Group compatible epics into one delivery plan. Work on independent tasks in parallel where authorized. Give each contributor a separate branch or worktree and avoid overlapping edits. Agree on shared contracts and fixtures first. Continue unblocked work when a prerequisite is pending.
3. Prefer one integrated PR per affected repository per sprint. Separate changes that require independent rollback, publication or review. Link the epic and each covered issue with fully qualified references. Include evidence against each criterion, skipped checks, launch order and rollback instructions. Use plain references for work that needs post-merge verification.
4. Run each repository's checks and a shared end-to-end scenario using disposable data. Refresh README, HANDOFF and Unreleased before pushing. A sprint request does not override release permissions, current checks, existing protections or publication rules. Ship compatible API changes before dependent clients. Verify each rollout before proceeding and stop dependent releases on regressions.
5. Move active cards to In Progress. After authorized delivery, record evidence on each completed issue, close it and verify Done on the board. Keep partial work open with an owner and next step. Close the epic only when all children and the integrated outcome are verified. Report PRs, deployed revisions and outstanding work across repositories.

Check both themes, keyboard and phone layouts for changed screens. Verify scoped reads after workspace changes and use synthetic demo data. Confirm the preview SHA before merging and smoke-test the affected routes after an authorized deployment.

## CI policy

Wait for the current PR checks before merging. Keep tests read-only on GitHub, pin actions by commit and use disposable data. Never pass production credentials to test jobs. Node 24 installs the lockfile with lifecycle scripts disabled, typechecks the UI, runs the Node tests and builds the production assets. Vercel handles previews and production independently.

Read [SKILLS.md](SKILLS.md), [CONTRIBUTING.md](CONTRIBUTING.md), [HANDOFF.md](HANDOFF.md) and the relevant feature docs before editing.

## Frontend boundaries

- Keep Developers under `src/ui/workspace`. The demo must use synthetic data only. Never persist keys in preferences, URLs or logs. Keep bearer tests in shared HTTP helpers with credentials omitted, fixed endpoints and redirects rejected. Keep diagnostics on an explicit field allowlist.
- Browser links identify requests by UUID. Keep terminal codes out of links, logs and storage. Refresh scope after workspace changes. Keep local assistant grants separate from CLI credentials. Only the signed-in granting user may approve a proposal, with a current digest and the server approval gate enabled. Rehearse both enabled and disabled states with disposable fixtures in `scripts/check-assistants.mjs`.
- Keep Markdown in sync with React guides through `src/lib/guides.mjs`. Preserve stable section IDs, test /llms.txt links and use current CLI, OpenAPI and [skill](https://github.com/shady-labs/downbad-skills) contracts. Never suggest putting credentials in chats. Label simulated onboarding clearly. Test scope denial and revocation against isolated data.

- Use Node 24, Express 5, React 19, TypeScript and esbuild. Keep Express routes in `src/site.mjs`, server rendering in `src/ui/render.tsx` and browser entry and hydration in `src/ui/main.tsx`. Edit source files. Leave generated `dist/` and `public/assets/` out of Git.
- Put route components in `src/ui/pages`, workspace features in `src/ui/workspace`, admin tools in `src/ui/admin` and reusable UI in `src/ui/shared`. Use React hooks for local state, URL hashes for dashboard sections and Zustand for shared preferences. Never persist secrets in browser state.
- Keep all UI code including the demo in strict TypeScript. Shared modules must stay independent of workspace, admin and page imports. Use `shared/useResource.ts` for cancellable reads and polling with stable loaders, `shared/theme.ts` for saved themes and `styles/app.css` for ordered imports. Check `tests/architecture.test.mjs` when adding entry points.
- Define typed contracts in `src/ui/shared/contracts.ts`. Use the shared request client, scoped resource hooks and same-origin gateway. Cancel stale reads and refresh affected data after writes. The [Go API](https://github.com/shady-labs/cockblock-api) owns authorization, PostgreSQL, migrations, monitoring and agent ingestion. [downbad-agent](https://github.com/shady-labs/downbad-agent) owns the native clients. Keep Supabase credentials and SQL out of the web repo.
- Build all new interactive graphs with `src/ui/shared/charts/Chart.tsx` and its range picker. Use one compact tooltip anchored to the selected stack. Keep healthy colors, dim neighbors and support hover, simple tap and keyboard. Leave gaps blank. Show counts and uptime for grouped readings only. Skip zoom, drag and fullscreen. Test both edges, phone widths, dialog placement and stale data. Infrastructure owns the saved Blocks or Line preference.
- Reuse Light and Graphite tokens and `BlockGraph.tsx`. Keep stacked blocks, yellow for healthy, purple for warning and coral for critical. Pair color with text. Keep missing samples blank. Use live public data on the homepage radar and `/radar`. Keep `/demo` simulated and isolated.

## Local checks

```sh
npm ci --ignore-scripts
npm run typecheck
npm test
npm run build
```

For UI changes run `npm start`, test desktop, mobile and keyboard navigation, and include Light and Graphite screenshots with safe sample data. Verify affected routes, gateway behavior and authentication boundaries with an isolated API. Vercel builds this repo in `team-shady/cockblock`. Only the backend production build runs Supabase migrations.

## Shared workflow

1. Start a short-lived branch from the latest `origin/master`. Preserve local edits. Use a fork if needed. Open a PR into protected `master` for each affected repo. Never push directly to `master`.
2. Keep the existing stack and component boundaries. Use **down bad** in product copy and docs. Preserve deployed URLs, passkey origins, cookies, configuration keys, agent identifiers and webhook headers. For a shared contract change, link the PRs, keep the old client working and deploy the compatible API first.
3. Add regression coverage for behavior changes. Run the local checks below. Report what ran, what skipped and any failures. Vercel previews do not run the full suite. Keep live credentials and customer data out of tests, previews, commits and logs.
4. Before each push, update [README.md](README.md), [HANDOFF.md](HANDOFF.md) and the Unreleased section of [CHANGELOG.md](CHANGELOG.md). Keep setup and the component map accurate. Record verification, rollout status and open work in the handoff. Track product ideas and shipped features in [web IDEAS.md](https://github.com/shady-labs/cockblock/blob/master/IDEAS.md).
5. Include test evidence and release considerations in the PR. Check the Vercel preview for the current head commit. Merge only when authorized and checks pass. Confirm GitHub removed the merged source branch. Leave unrelated branches alone.
6. Merging into `master` triggers production on Vercel, including docs-only merges. After release, verify the deployed SHA, affected pilot routes and [health](https://overline-pilot.vercel.app/health). Follow [RELEASING.md](RELEASING.md) for deployment and rollback. A ready preview alone does not confirm production.
