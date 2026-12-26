# Changelog

## Unreleased

- Choose Both during enrollment to link a private uptime check automatically after the first server report. Reuse a compatible check without changing its schedule. The existing-server shortcut works without a reinstall.

- Choose a website, server, cloud VM, Docker host or assistant from Add monitoring. Resume enrollment through sign-up or sign-in and verify the first host report.
- Link existing monitors and servers privately. Compare uptime failures with nearby host readings and keep each resource independent.

- Manage signed stable agent updates per machine. Enable existing installations with a verified command, inspect outcomes, schedule a daily UTC window, pin a release or switch to manual.
- Preserve the optional agent version and installation type when forwarding machine reports. Existing reporters remain compatible.

- Pin verified agent v1.4.0 downloads for Windows, macOS and Linux. Check the legacy Linux enrollment helper against the signed installer from the same release.
- Start with a website, machine or status page. Add a backup passkey and review assistant access separately.
- Keep server removal tied to one machine and require confirmation before replacing a monitor target.
- Show actual coverage, overdue checks, first reports, delivery outcomes and incomplete inventories. Separate incident impact from progress.
- Simplify mobile navigation, setup, history, administration and integrations. Keep the dotted background and lowercase radar label.
- Cancel late gateway response bodies after browser navigation.

- Use signed v1.3.0 agent downloads for browser verification. Keep SSH and Windows fallback codes private.

- Add /connect for machine approval and progress. AI & Integrations keeps optional MCP access separate.

- The native agent requests the default browser during enrollment. Keep the private terminal open for the code, progress and retry guidance.

- Assistants should offer native Approve and Decline choices when supported and ask in chat otherwise. Users still handle OS and browser approvals.

- Use agent v1.2.0 for native browser enrollment on Windows, macOS and Linux. Windows no longer needs a downloaded PowerShell script. Linux retains Docker.

- Enable the setup buttons once they can respond to the first click.

- Connect a Windows, macOS or Linux machine from a short prompt. Approve once in your browser and let the helper install and confirm the first report without MCP.

- Add **Monitor this PC** to Set up with AI. The Windows guide explains browser permission, private PowerShell enrollment and how to verify the first report.

- Fix clipped navigation labels and wrapped menus in the collapsed desktop sidebar. Use the new toggle by the logo to switch between icons and full labels.

- Show a yellow count for pending assistant proposals in the workspace sidebar. Choose Approvals to review them directly.

- Add workspace consent, connected clients and revocation for separate CLI and MCP sessions. Review assistant activity and individual proposals in Developers.
- Check signed CLI availability, provide OS-specific commands and keep the HTML and Markdown setup guides aligned. Forward workspace assertions and correlation IDs for bearer clients without session cookies.

- Clear dashboard access and pending controls on workspace changes, revoked sessions and admin exit. Refresh developer tests when keys change across tabs.

- Summarize sprint progress by epic and expand individual tasks on request or when they need attention.

- Document [sprint delivery](AGENTS.md#sprint-delivery) with cross-repository epics, dependencies and verification before closing issues.

- Document the [naming overlap and product differences](IDEAS.md#product-name-and-differentiation) for launch planning.

- Restore GitHub Actions checks on pull requests and master.

- Publish the [proposed roadmap](IDEAS.md#proposed-roadmap) for Sprints 4.4–9.5 with release checks and [team discussion questions](IDEAS.md#questions-for-the-team).

- Add Developers, CLI and MCP setup, Markdown guides, agent prompt examples, redacted diagnostics and deployment markers with before/after latency.

- Show a pixel bot on slow page and panel loads in Light and Graphite. Reduced motion keeps it still.

- Share lightweight stack inspection across charts. Add monitor percentiles, tiered infrastructure history, separate network directions, persistent Infrastructure style and public uptime windows with automatic refresh.

- Default to Live and show range-specific historical graphs with interval coverage and hover, touch and keyboard inspection.

- Drive the homepage hero with the live gateway. Show check ages and due times, animate new readings and cancel abandoned radar requests.

- Show whether a monitor is private, on the status page, on public radar or on both. Share theme loading and polling, split app styles and type-check the demo.

- Document React component placement, typed requests, theme conventions and the API boundary in AGENTS.md alongside the shared branch, verification and release workflow.

- Add live checks to the homepage, /radar and individual service histories with check counts, latency and observed uptime. Lowercase down bad throughout the UI and documentation.

- Windows setup installs **down bad Agent** as a service that starts at boot and runs after sign-out. The setup and docs explain administrator consent, what the agent reports and where operators can inspect, stop or remove it. Linux keeps its Docker setup.

## Health colors

- Yellow means normal, purple means warning and coral marks critical readings. The newest stack keeps its color in both themes. Critical readings have a subtle glow.
- Blocks and Line share CPU, RAM and disk thresholds of 70% and 90%. Throughput is neutral. Monitor and public charts reflect check outcomes.

## Shared block graphs · PR #9

- Infrastructure defaults to 24 samples with a yellow newest stack, purple CPU and disk history and yellow memory and network history. Time filters remain below the graphs.
- Monitor results, public uptime, homepage previews and sign-in artwork share the same block design. Warning colors distinguish failures.

## Infrastructure graphs · PR #8

- The default graph now packs ten-row stacks edge to edge, even with few reports. Neutral history and a yellow latest reading replace solid purple bars. Reduced motion disables the drop effect.

## Public status pages

- See the current UTC snapshot, operational counts and active incidents before the service list. Paused monitors prevent an all-clear.
- Select a title to share an incident. Read the newest update first and expand past timelines on demand.

## Infrastructure charts · PR #6

- Infrastructure now shows one solid bar per report. Bars and lines stay still between reports. Choose a one-, five- or ten-minute window ending at the latest sample.
- The visible console checks for reports every five seconds. The agent reporting interval stays at 30 seconds by default.

## Earlier releases

### Infrastructure

- Choose Windows, macOS or Linux in Add server for the matching install command. Server telemetry identifies the reporting OS.
- Switch servers with keyboard-accessible tabs, inspect resource charts and expand Docker or private checks.

### Workspace

- Shared inputs, keyboard-accessible dropdowns and collapsible workspace tools simplify navigation.
- Purple telemetry accents carry through cards, tables, section headings and incident panels in Light and Graphite.
