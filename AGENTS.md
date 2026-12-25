# down bad web

## CI policy

Wait for the current PR checks before merging. Keep tests read-only on GitHub, pin actions by commit and use disposable data. Never pass production credentials to test jobs. Node 24 installs the lockfile with lifecycle scripts disabled, typechecks the UI, runs the Node tests and builds the production assets. Vercel handles previews and production independently.

Read [SKILLS.md](SKILLS.md), [CONTRIBUTING.md](CONTRIBUTING.md), [HANDOFF.md](HANDOFF.md) and the relevant feature docs before editing.

## Frontend boundaries

- Keep Developers under `src/ui/workspace`. The demo must use synthetic data only. Never persist keys in preferences, URLs or logs. Keep bearer tests in shared HTTP helpers with credentials omitted, fixed endpoints and redirects rejected. Keep diagnostics on an explicit field allowlist.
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
