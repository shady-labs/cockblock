# Product ideas

Start with the problem a visitor or operator has. This is a working list, not a release schedule. When a change ships, move it to Shipped with a PR link. Add any open follow-up as a separate item.

## Next

1. **Email subscriptions by service.** Visitors pick the services they rely on, confirm their address and get one message per relevant update. Include a one-click unsubscribe and test duplicate delivery retries.
2. **Scheduled maintenance.** Show upcoming work in the visitor’s time zone. Let operators schedule the affected services and extend, cancel or close a window. Keep monitoring results visible throughout.
3. **Incident communication.** Add templates for investigation, mitigation and recovery, a next-update deadline and a private reminder to the responder. Never publish a draft automatically.

## Then

- **Custom domains and branding.** Verify domain ownership, provision HTTPS and preview a logo and support link in both themes. Preserve the original page URL.
- **Service groups and regions.** Group related services and let visitors filter by location. Keep page-wide incidents visible across filters.
- **Incident archive.** Give each incident its own permanent page with duration, postmortem link and searchable history beyond the current snapshot.
- **Shareable reliability reports.** Compare monthly availability against a target. Report sample coverage and gaps separately so missing data can’t inflate confidence.
- **Embeddable badge.** Let a team display one service’s health in a README or app and link directly to the status page. Show an unknown state when stale.

## Operator tools

- **Network capacity.** Allow a per-interface speed limit so operators can distinguish high traffic from saturation. Keep unknown capacity neutral.
- **Windows service validation.** Verify reporting across sign-out and reboot on a disposable Windows host.
- **Agent diagnostics.** Show the last successful report, installed version and actionable steps for missing Docker access or delayed private checks.
- **Developer follow-ups.** Browser device authorization without manual key entry, per-tool audit outcomes, explicit confirmation for scoped MCP writes, deployment webhooks, signed CLI binaries and private-check configuration through the agent.

## Shipped

- Sprint 4 · [Developer console and AI onboarding](https://github.com/shady-labs/cockblock/pulls?q=head%3Afeat%2Fai-developers), [scoped REST, read-only MCP, CLI and deployment events](https://github.com/shady-labs/cockblock-api/pulls?q=head%3Afeat%2Fai-developers), diagnostic exports, monitoring as code and [seven agent skills](https://github.com/shady-labs/downbad-skills).

- [Pixel bot loader](https://github.com/shady-labs/cockblock/pulls?q=is%3Apr+head%3Afeat%2Fpixel-loader) for slow requests in both themes with a still pose for reduced motion.

- Sprint 3.5 brings shared chart inspection, monitor analytics, infrastructure trends and refreshing public uptime windows. [API PR #15](https://github.com/shady-labs/cockblock-api/pull/15).

- Compare radar response times across Live, 24h, 7d, 30d and 90d. [History API](https://github.com/shady-labs/cockblock-api/pull/14).

- Live gateway hero and ten-second radar refresh with per-monitor ages and due times. [Timing API](https://github.com/shady-labs/cockblock-api/pull/13).

- Show the actual audience of each monitor, including checks listed on both public surfaces. [Visibility API](https://github.com/shady-labs/cockblock-api/pull/12).

- [down bad radar](https://overline-pilot.vercel.app/radar) and a live homepage sample. [Feed PR](https://github.com/shady-labs/cockblock-api/pull/10).

- Health colors for each sample, a threshold key and a simulated CPU spike in the demo.

- Shared the original 24-sample Infrastructure block style across the site. See the [console guide](README.md#infrastructure-console).

- Public incident anchors, newest-first active timelines, resolved disclosures and UTC snapshot time. See the [status page guide](README.md#publish-a-standalone-status-page).
- [Steady telemetry charts and five-second polling](https://github.com/shady-labs/cockblock/pull/6).
