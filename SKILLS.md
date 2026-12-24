# down bad frontend engineering

## Choose the relevant guidance

- Use [Frontend Design](https://www.skills.sh/anthropics/skills/frontend-design) when designing a screen or revising the visual hierarchy. Use [Web Design Guidelines](https://www.skills.sh/vercel-labs/agent-skills/web-design-guidelines) to review accessibility, responsive layout, and interactions.
- Use [Design System Patterns](https://www.skills.sh/wshobson/agents/design-system-patterns) when changing tokens, themes, or shared component variants.
- Use [React Composition Patterns](https://www.skills.sh/vercel-labs/agent-skills/composition-patterns) when shaping component boundaries and [React Best Practices](https://www.skills.sh/vercel-labs/agent-skills/react-best-practices) when profiling a render or a bundle.
- Use [API Design Principles](https://www.skills.sh/wshobson/agents/api-design-principles) for contract changes and [Playwright CLI](https://www.skills.sh/microsoft/playwright-cli/playwright-cli) for browser verification.

## Render from React

Express owns the route and authorization boundary. The browser entry selects a React route. Workspace screens load their feature modules through Suspense. The homepage is server-rendered and hydrated for the interactive preview. Help and status pages render on the server. Keep route-specific behavior with the route and shared components in `src/ui/shared`.

Keep the design anchored in monitoring activity. Use the signal colors, theme tokens, check history, and compact tables to explain state. Keep important actions labeled, and pair all status colors with text. Test both themes, keyboard navigation, and narrow viewports.

## Keep state with its owner

Keep form values, selections, dialogs, and filters in the owning component. Use the URL hash for workspace and admin sections. Store theme and sidebar preferences in Zustand through narrow selectors. Fetch server resources through the typed request client and scoped resource hook. Cancel obsolete reads on navigation or refresh. Invalidate the relevant resource after mutations. Keep API values, passkeys, installer codes, and workspace keys out of persisted browser state.

React components should map typed props to UI. Keep formatting, validation, payload construction, and derived values pure where useful. Use TypeScript types at each API, component, and state boundary. Keep resource contracts in `src/ui/shared/contracts.ts`. Validate new external input at the boundary and keep the server authoritative.

## Build and verify

Run `npm run typecheck`, `npm test`, and `npm run build` with Node 24. Start via `npm start`. The esbuild entry points generate browser assets under `public/assets` and the Express renderer under `dist`. Source templates and generated assets belong to different layers. Add source through a feature module or build entry point and leave generated output out of Git.

Use `/demo` for isolated UI checks and `/app` with the local PostgreSQL-backed API for passkey and session checks. Verify the same-origin gateway, asset serving, status HTML and JSON, and admin authorization when changing route or deployment behavior.
