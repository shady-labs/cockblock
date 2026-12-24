# Contributing to Overline web

Create a short-lived branch from `master`. Use a fork if you lack write access. For larger changes, discuss the user problem in an issue first. Report vulnerabilities [privately](SECURITY.md).

Use Node 24, run `npm ci --ignore-scripts` and `npm test`. Run `npm run build`. Exercise the local demo, check keyboard navigation and include Light and Graphite screenshots with sample data. Keep API calls in the browser client. Everything under `src/client` is public. Keep server credentials and database code out of this repo.

Open a PR into `master`. Include a regression test, verification steps and rollout notes. For changes to shared API contracts, link the companion PR and keep the existing client working until the new one is deployed. Update HANDOFF.md before pushing. Contributions use the [MIT license](LICENSE).
