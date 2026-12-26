# Product ideas

Start with the problem a visitor or operator has. This is a working list, not a release schedule. When a change ships, move it to Shipped with a PR link. Add any open follow-up as a separate item.

## Product direction

**down bad brings observability, security and incident management together for developers and their AI agents.** A service can answer every check while its security posture changes. Show availability, security findings and monitoring coverage separately.

> Know what’s running. Know what’s breaking. Know what’s at risk.

Give Security its own workspace area. Teams can start with an authorized integration or an enrolled host, even without uptime monitors. Link findings to assets, deployments, alerts and incidents. Keep investigation evidence private. Operators decide what belongs on a public status page.

Describe what each shipped check observes, its limits and when it last ran. Never promise that a clean dashboard proves a system is secure.

## Product name and differentiation

**Open question for launch.** [DownBad](https://downbad.app/) already offers monitoring under a name that sounds identical to ours. Both products offer uptime checks, heartbeats, alerts, incident updates, status pages and AI integrations. Someone searching for “down bad monitoring” or asking an assistant to install “downbad” could easily pick the other service.

### Which integration belongs to which product?

| | Our down bad | DownBad at downbad.app |
| --- | --- | --- |
| Publisher | [shady-labs](https://github.com/shady-labs) | [downbadapp](https://github.com/downbadapp) |
| AI integration | [Seven skills](https://github.com/shady-labs/downbad-skills) and [read-only MCP tools](https://cockblock.vercel.app/docs#mcp) | [Plugin with four skills](https://github.com/downbadapp/downbad-plugin) and [MCP tools](https://downbad.app/docs/how-to/mcp-server/) that include writes |
| Starting point | Enroll a host, add a monitor or publish a standalone status page | Enter a domain to discover website, certificate, DNS and registration checks |

The [MCP Registry entry](https://registry.modelcontextprotocol.io/v0.1/servers?search=app.downbad) named `app.downbad/mcp` points to the other publisher. Use our own docs for connection details. Check the publisher and endpoint before providing a workspace credential.

### Where we differ

Our [native agent](https://github.com/shady-labs/downbad-agent) lets an operator investigate what is happening inside a server. For example, when a website slows down, they can compare the public check with CPU, memory, disk and network history, Docker state and a private service check. That is a useful demo we can show today. The broader security and infrastructure management ideas below remain proposals.

Their [product page](https://downbad.app/) and [changelog](https://downbad.app/changelog) highlight multi-region confirmation, browser checks and maintenance windows. Their plugin describes a workflow for diagnosing an incident and rechecking after a fix. We could test whether showing the original failure alongside a fresh recovery check helps operators decide when to resolve an incident.

This comparison uses public documentation. We did not test their paid dashboard or find public documentation for a comparable host agent. The overlap alone says nothing about copying.

### Questions before choosing a domain

- Can a developer find the right project, plugin and MCP endpoint from the spoken name alone? Ask a few people to try without giving them a link or using credentials.
- Should we keep the name or shortlist distinct alternatives? Check search results, domains, GitHub, skills.sh and the MCP Registry for each candidate.
- Which first demo best explains our value to a small team managing its own servers?

Record the decision here before changing names. Any rename needs a compatibility plan for existing URLs, passkey origins, installers, agent identities, CLI commands and integrations.

## down bad Security

Build a lightweight security workspace for developers, startups and small infrastructure teams. Start with one host or authorized integration. Help the operator identify a meaningful change, review the evidence and verify a fix. Make monitoring useful without requiring an AI connection or permission to change infrastructure.

### What a customer should be able to do

A small team deploys an application, connects its repository and enrolls one server. The next morning the team wants five answers in one workspace. The proposed products share an asset inventory, owners and a timeline so the team can move from a symptom to an action without copying data between tools.

| Customer question | Where to start | What the operator should see |
| --- | --- | --- |
| Is it running? | Monitors | Website, API, TCP and heartbeat results with last check and coverage |
| Is it performing well? | Infrastructure and Deployments | Host, Docker and Kubernetes health alongside releases and latency trends |
| Is it configured as intended? | Security, Identities and Policies | Changes from the approved baseline, who has access and which fixes are due |
| Is anything suspicious happening? | Security inbox and Investigations | Related observations, supporting evidence, confidence and gaps |
| What should we do now? | Incidents and Status Pages | A responsible owner, recovery steps, a private timeline and an approved public update |

Developers should be able to use the dashboard, REST API, CLI, MCP or agent skills within the same workspace permissions. Keep the core workflow usable without an AI provider.

### First-run experience to prototype

1. **Choose scope.** Create or select a workspace and environment. Start with one public endpoint, an enrolled host or a read-only integration. Explain what each choice can observe.
2. **Connect.** Offer one verified install command for supported systems. Explain optional host and container permissions before enrollment. Offer GitHub and other connectors separately.
3. **Review.** Show proposed assets, duplicates, owners, check intervals, collected fields and notification destinations. Default to private visibility. Let users decline individual collectors.
4. **Return the first report.** Separate active findings from missing permissions, pending readings and unsupported checks. Recommend a next action and link to evidence. Show when the report will refresh.
5. **Stay useful.** Notify the owner when risk changes, group repeated observations and verify fixes with fresh evidence. Let a connected assistant summarize the same authorized report.

**Prompt to try in a future demo**

> I just deployed my app. Show me what down bad can monitor, what access it needs and what I should fix first. Ask before changing anything.

### How to use this document

The sprint numbers describe a proposed sequence. Only [Shipped](#shipped) records delivered work. Product names are working titles. For a planning discussion, pick a customer question, identify the smallest useful release and agree on an observable release check. Capture unresolved decisions in [Questions for the team](#questions-for-the-team).

## Proposed roadmap

| Sprint | Goal | First useful outcome |
| --- | --- | --- |
| 4.4 | Internal security hardening | Verify release safeguards, permissions and recovery before extending access |
| 4.5 | Seamless AI onboarding | Authorize an assistant, review a plan and audit its actions |
| 4.6 | Browser-first machine setup | Connect one machine and confirm its first report independently of assistant access |
| 4.7 | Product quality and reliability | Make destructive actions explicit, flag incomplete evidence and recover interrupted setup |
| 4.8 | Unified onboarding | Choose the target, verify coverage and link servers to uptime checks |
| 4.9 | One browser approval | Create or reuse and link private uptime checks after host enrollment |
| 4.8 (conditional) | Performance and scalability | Use repeated measurements to choose the first bottleneck to address |
| 5 | Security dashboard, asset inventory and findings | Connect one asset, understand coverage and verify a fix |
| 5.5 | Host, Docker, runtime and change monitoring | Review changes on enrolled machines with explicit consent |
| 6 | Incident response and communication | Coordinate responders and approve public updates |
| 6.5 | Vulnerability management and security integrations | Match advisory data to inventory and prioritize remediation |
| 7 | Identity security and unified investigations | Link access changes, findings and deployments with evidence |
| 7.5 | AI agent security and governance | Review tool permissions, usage and approval decisions |
| 8 | Cloud and Kubernetes security | Compare posture and coverage across accounts and clusters |
| 8.5 | Preventive policies and MCP Gateway | Preview and enforce selected policies on authorized connections |
| 9 | Recovery readiness, compliance and reporting | Verify a recovery exercise and export evidence with gaps |
| 9.5 | Advanced infrastructure management | Preview, approve and verify a limited operational change |

**Delivery boundaries.** Start with a finding a customer can resolve on one asset. Add sources once that workflow works. Build investigations from recorded observations before using AI to summarize them. Offer enforcement and infrastructure changes only after approval, audit and recovery controls have been tested.

## Sprint 4.4 · Internal security hardening

Protect down bad before expanding what connected assistants can do. Keep the existing PR-only workflow. Record the tested revision, local checks, migration rehearsal where applicable and recovery steps in each release PR.

- **Release safeguards.** Verify secret scanning, push protection, dependency updates and a monitored private reporting channel. Test with synthetic data.
- **Access boundaries.** Verify that migration privileges stay separate from the serving application. Exercise workspace isolation, credential rotation and revocation across the API, dashboard, agent and CLI.
- **Audit and recovery.** Define which privileged operations must record an actor, decision and outcome. Test retention through offboarding and practice restoring a prior release with compatible data.

**Release check.** Document the evidence privately, assign remaining work and retest fixes. Keep MCP read-only until the approval and audit checks in Sprint 4.5 pass.

## Sprint 4.5 · Seamless AI onboarding

A developer should be able to ask an assistant to set up monitoring for a repository, authorize one workspace in a browser, review a plan and verify the first checks without copying credentials into chat.

### Connect and review

1. **Browser authorization.** Let CLI and MCP clients request scoped OAuth access without manual key entry. Show the client, workspace and permissions before approval. Support expiry and revocation. Keep read-only access as the default.
2. **Project discovery.** Identify public services from deployment metadata and routes without reading secrets. Separate production from previews, flag private targets and match existing monitors before proposing changes.
3. **Per-tool audit history.** Show who called which MCP tool, when, in which workspace and whether it succeeded, failed or was denied. Omit credentials, raw arguments and results.
4. **Approved MCP writes.** Preview monitor, alert and status page changes. Require explicit write scopes and confirmation of the reviewed changes. Test cancellation, retries and revoked access.

### Install and operate

5. **One-line CLI installation.** Offer copyable shell and PowerShell commands that select the correct OS and CPU and verify the download.
6. **Signed releases and automatic updates.** Verify signatures before installing or updating. Allow version pinning and keep the previous working binary if an update fails.
7. **GitHub and Vercel deployment tracking.** Import successful deployments automatically. Verify webhook signatures, deduplicate retries and distinguish environments. Keep manual and CI recording available.
8. **Infrastructure as code.** Extend `downbad.yaml` to manage server bindings, Docker monitoring and agent-run private checks. Keep secrets outside the file and support validation, dry runs and repeatable applies.

### Protect down bad itself

- Test workspace isolation and least privilege across the dashboard, API, agents and MCP. Keep platform administration separate from assistant access. Support credential rotation and prompt revocation.
- Require explicit opt-in for security telemetry. Document collected fields, access, retention, deletion and how to disable collection. Exclude secret values and raw payloads from audit records and AI exports.
- Verify agent and CLI releases, maintain a private vulnerability reporting process and arrange an independent security review. Track remediation and retest findings before making security claims.

**End-to-end check.** On a fresh project, authorize a workspace, discover services, approve the plan and verify the first readings. Run setup again and confirm it proposes no duplicate resources. Revoke access and confirm the assistant can no longer read or change the workspace.

## Sprint 4.6 · Browser-first machine setup

- Monitor a machine without granting AI access. Identify the host and workspace before user approval. Show success only after a real first report.
- Support local browser verification, private-code fallback for SSH and restricted browsers, and existing Docker and manual installs.
- Offer optional MCP after success with a separate connection. Test denial, retry and desktop service startup on each OS.

## Sprint 4.7 · Product quality and reliability

[Delivery board](https://github.com/orgs/shady-labs/projects/1/views/9) · [All epics](https://github.com/orgs/shady-labs/projects/1/views/1)

The 4.7 rollout covers data integrity, observation quality, setup recovery and a simpler interface. The delivery board tracks remaining verification. Use each epic’s native sub-issues for scope, acceptance tests and blockers.

| Epic | Customer outcome | Evidence to close |
| --- | --- | --- |
| [Data integrity](https://github.com/shady-labs/downbad-infra/issues/98) | A refresh cannot redirect a removal. Editing a target cannot silently erase checks. | Race a server refresh and exercise target changes through the UI, CLI and API. |
| [Monitoring reliability](https://github.com/shady-labs/downbad-infra/issues/99) | Customers can trust freshness, alert ordering and recovery announcements. | Pause and resume checks, delay a webhook and compare partial Docker evidence across the dashboard, status page and assistant where applicable. |
| [Agent reliability](https://github.com/shady-labs/downbad-agent/issues/28) | Interrupted setup can resume safely without overwriting an existing server. | Lose a ticket response, expire a request and verify first reports on Windows, macOS and Linux. Keep [Windows #27](https://github.com/shady-labs/downbad-agent/issues/27) at P3 for the next agent release. |
| [Customer experience](https://github.com/shady-labs/downbad-interface/issues/72) | New users can choose their first task, retain account access and get a useful result. | Rehearse an empty workspace, passkey continuity, a manual incident and optional assistant access using both themes and a keyboard. |

Start independent tasks together. Ship compatible API changes before dependent clients. Review release evidence per epic and preserve historical data, existing reporter identities and compatibility with previous clients.

## Sprint 4.8 · Conditional performance work

Review the [frontend](https://github.com/shady-labs/downbad-interface/issues/45) and [backend](https://github.com/shady-labs/downbad-infra/issues/68) performance epics. Measure cold and warm loads, dense dashboards, polling and worker lag. Select work only if measurements show a customer impact. Keep the existing cards in their current sprints until that decision.

## Sprint 5 · Security overview, asset inventory and findings

### Security Pulse · Dashboard and findings engine

Show affected assets, open findings by severity, recent changes and a separate coverage indicator. Calculate coverage from fresh results divided by applicable enabled checks. Show disabled, unsupported and stale checks alongside that figure so a user can see what is missing.

An operator should be able to answer “What changed, what needs attention and what are we missing?”

- **Inventory and coverage.** Group authorized domains, services, hosts and identities by owner and environment. Show the source, last observation and coverage gaps. Distinguish a healthy check from a disabled, unsupported or stale check.
- **Website monitoring.** Track domain and certificate expiry, certificate changes, DNS changes, HTTPS settings and security headers. Offer opt-in content change detection with exclusions for dynamic sections.
- **Configuration and access.** Compare reported settings with team-approved baselines for exposure, authentication, encryption, permissions, updates, isolation and environment boundaries. Let operators review and accept intended changes.
- **Findings.** Show severity, resource, evidence, source, first and last seen, owner, status and remediation guidance. Group repeated observations. Support acknowledgement, time-limited exceptions with reasons, verification and reopening.
- **Alerts.** Route new or worsening findings by severity and environment. Give responders a direct link to the evidence and suppress duplicate notifications.

**Example.** A website still answers requests, but a certificate needs renewal. Show the site as available, create one finding with its expiry date and owner, and keep the finding open while fresh checks are unavailable. A new valid certificate should close the finding with a verification timestamp.

**Release check.** Simulate a configuration change while uptime stays healthy. Expect one finding, a visible coverage gap if reporting stops and verified resolution only after a fresh observation.

## Sprint 5.5 · Host, Docker and change monitoring

### Optional security module for the existing Go agent

Reuse enrollment and secure reporting. Keep metrics, Docker inventory and private service checks independently selectable. Add small collectors for process and service changes, authentication events, file metadata, network activity, configuration changes and operating system update status. Publish a capability matrix for Linux, Windows and macOS.

Start with bounded summaries and approved paths. Give each collector a CPU, memory, disk and network budget. Show the last successful report and dropped event count. If reporting is interrupted, bound local buffering and mark the gap when connectivity returns. Integrate existing endpoint and runtime tools for deeper inspection.

### Change Watch · Configuration integrity

Let owners approve a baseline per environment. Show before and after values for safe settings, timestamps, the reporting source and the actor when known. Track changes to selected files, services, firewall rules, permissions and container settings. Extend this history to repositories, Kubernetes and automation workflows as integrations ship.

Retain observed changes even when a later reading matches the baseline. Distinguish event history from periodic snapshots and show gaps between readings. Accepting a new baseline should preserve the previous history.

### Runtime Watch · Host and container activity

- **Host activity.** Let operators select signals for authentication anomalies, account and privilege changes, unexpected processes, services, listening ports, firewall changes, resource spikes and unusual network activity.
- **Host posture.** Report pending security updates and changes to selected critical files using metadata or digests. Keep file contents on the host.
- **Containers.** Flag privileged workloads, root execution, sensitive mounts, runtime socket access and changes to isolation settings. Associate image findings with running workloads.
- **Collection controls.** Explain permissions, resource costs and supported checks per operating system. Keep existing installations unchanged until enabled. Report unavailable signals when permissions are insufficient.

**Release check.** In a disposable environment, record a harmless baseline change and its reversal. Confirm both observations remain visible, repeat reports are grouped and disabling the module stops collection.

## Sprint 6 · Incidents and communication

Give responders a shared incident dashboard with severity, owner, affected resources, internal notes and a timeline from investigation through resolution. Allow manual incidents and escalation from monitors, infrastructure alerts or security findings. Keep internal evidence separate from public updates.

1. **Email subscriptions by service.** Visitors pick the services they rely on, confirm their address and get one message per relevant update. Include a one-click unsubscribe and test duplicate delivery retries.
2. **Scheduled maintenance.** Show upcoming work in the visitor’s time zone. Let operators schedule the affected services and extend, cancel or close a window. Keep monitoring results visible throughout.
3. **Incident communication.** Add templates for investigation, mitigation and recovery, a next-update deadline and a private reminder to the responder. Never publish a draft automatically.
4. **Delivery and history.** Add email, Slack, Discord and Telegram alongside webhooks. Show delivery outcomes and retries. Give resolved incidents a searchable archive, permanent links, durations and optional postmortems.

**Release check.** Escalate a private finding, assign an owner, send a test notification and publish a separately reviewed service update. Verify that no private evidence appears on the status page, in subscriber email or in public history.

## Sprint 6.5 · Vulnerability management and security integrations

### From software inventory to a verified fix

An operator needs to know which running assets are affected, why a finding deserves attention and whether the deployed fix worked. Start with one authorized repository and one image inventory. Add operating system packages and application dependencies as coverage improves.

1. **Inventory.** Accept a software bill of materials (SBOM), package inventory or authorized scanner report. Keep the component name, ecosystem, version, distribution, image digest, asset, environment, observation time and source. Distinguish a repository dependency from software observed on a running asset.
2. **Match.** Normalize advisory identifiers and aliases. Check the affected version range against the right distribution or ecosystem. Prefer vendor guidance for backported fixes. Preserve disagreements and mark ambiguous matches for review.
3. **Prioritize.** Explain severity, reported exploitation, estimated likelihood, asset importance, exposure and evidence freshness separately. Highlight unknown context. A matching advisory alone does not establish that a customer was compromised.
4. **Remediate.** Show the affected version, available fixed version, vendor guidance, assigned owner and review date. If a fix is unavailable, record a temporary mitigation or time-limited exception with a reason.
5. **Verify.** Check the deployed artifact or fresh inventory after a release. Keep unresolved assets visible even if the source repository is fixed. Reopen the finding if the affected version returns.

| Candidate source | Proposed use | What to preserve |
| --- | --- | --- |
| [NVD](https://nvd.nist.gov/) | CVE references and severity data | Original scoring source and date |
| [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) | Flag known exploitation in the wild | Catalog reference and date added |
| [OSV](https://osv.dev/) | Open-source package and version matching | Ecosystem, aliases and affected ranges |
| [GitHub Advisory Database](https://github.com/advisories) | Repository and dependency context | Advisory reference and linked package |
| [EPSS](https://www.first.org/epss/) | Add a dated estimate of exploitation likelihood | Score date and uncertainty |
| Vendor advisories | Validate supported versions, patches and mitigations | Product edition, distribution and release notes |

Use authorized inventory and published advisories. Keep assessment passive. Never attempt exploitation against customer services. Before adopting a feed, check its license, refresh limits, supported ecosystems and fallback behavior. Show source freshness when a feed is delayed.

### Security inbox · One queue across integrations

- **GitHub first.** Import authorized dependency and secret scanning alerts without secret values. Track repository permissions, branch rules, CI configuration and deployment provenance. Link affected releases to running assets where evidence supports the link.
- **Scanner and runtime findings.** Accept Trivy reports and Falco events from customer-managed deployments. Preserve each provider’s evidence reference. Defer full cloud and cluster inventory to Sprint 8.
- **Other providers.** Consider Cloudflare, infrastructure access logs, endpoint protection tools and signed generic webhooks. Verify source identity, deduplicate retries, surface ingestion delays and show missing permissions.
- **Triage.** Retain source IDs when combining duplicate findings. Let teams assign, acknowledge, resolve, reopen and correct a grouping. Keep connector health separate from finding severity.

**Release check.** Replay two synthetic reports that use different identifiers for the same advisory. Expect one finding linked to both sources. Upgrade one of two affected assets and verify the second stays open. Disconnect the feed and confirm stale evidence cannot close a finding.

## Sprint 7 · Identity security and unified investigations

### Identity Watch · Access and credential hygiene

- **Identity activity.** Review unusual sign-ins, new credentials, privilege changes, service account use, dormant identities and unexpected access across environments. Treat unfamiliar activity as a signal for review.
- **Access inventory.** Map human, service and AI identities to owners, authorized resources, effective roles and environments. Compare changes over time and highlight permissions that need review.
- **Credential lifecycle.** Import metadata from authorized identity providers and secret managers. Track ownership, issue date, expiry, last use, rotation deadlines and revocation status. Support reminders and verification of replacement. Never ingest credential values or include them in notifications.
- **Coverage.** Distinguish an inactive identity from one whose provider does not report last use. Verify that reconnecting an integration does not duplicate findings or erase their history.

### How events become an investigation

An observation records one source’s evidence. A finding describes something an owner can address. An investigation brings related evidence together for review. An incident opens when a responder decides coordinated action is needed.

### Unified investigations

- **Investigation timeline.** Group related findings, access events, deployments, runtime changes and availability observations by asset, identity and time. Preserve original timestamps, source links and gaps. Allow responders to split unrelated events.
- **AI assistance.** Add dedicated read-only security scopes. Summarize selected evidence, explain uncertainty and suggest defensive follow-up. Treat event text as untrusted data. Require human review before remediation or publication.
- **Responder workflow.** Send one grouped notification with severity, environment, affected resources and event count. Let the recipient acknowledge it, inspect the timeline, assign an owner or open a private incident. Preserve links back to each finding.
- **MCP questions.** Support “Which agents gained permissions this week?”, “What changed around this alert?” and “Which findings still need verification?” Return source references and missing context with each answer.

**Release check.** A responder can trace every claim in a generated summary to authorized evidence. Missing context stays explicit. Timing alone never establishes cause.

## Sprint 7.5 · AI agent security and governance

### AI Guard · Which tools can act on our behalf?

Start with down bad’s own assistant connections. Expand to authorized providers that expose permissions or activity. Keep the monitoring agent on a server distinct from an AI client that can request actions.

- **Inventory.** Show each client, tool server, owner, workspace, environment, authentication method, permitted tools, credential expiry and last observed use. Label declared, observed and unknown permissions distinctly.
- **Permission review.** Compare grants with the team’s environment policy. Flag unused privileges and unexpected changes for an owner to review. Do not infer inactivity when an integration lacks usage history.
- **Activity and approvals.** Show recent tool calls, requesting identity, policy decision, approver, outcome and correlation ID. Keep raw prompts, secrets and sensitive arguments out of the timeline.
- **Response.** Let an authorized owner revoke a down bad connection, review affected workflows and confirm that access ended. Link to the provider for actions outside our control. Offer an emergency pause for supported connections.
- **Dashboard.** Show connected agents, registered MCP servers, pending approvals, permission reviews and expiring credentials. Link each count to its underlying records.

**Release check.** Compare two simulated clients with different grants. Verify that a reviewer can distinguish a denied request from a completed change, revoke one client without affecting the other and see where provider coverage ends.

## Sprint 8 · Cloud and Kubernetes security

- Import AWS, Azure and Google Cloud findings through opt-in, read-only integrations. Map resources and identities to accounts, regions, projects and environments. Show coverage and permission gaps.
- Compare access policies, exposure, encryption and resource configuration against approved baselines. Prioritize findings by impact and scope.
- Start with one provider and a read-only Kubernetes integration. Map clusters, namespaces, workloads, service identities and image digests. Import authorized audit events, workload configuration and role changes. Link existing scanner findings instead of duplicating them.
- Compare environments using explicit baselines. Show resources excluded by the integration scope and distinguish unsupported signals from failed collection. Keep operational changes separate until Sprint 9.5.

**Release check.** Connect two test environments with similar resource names. Confirm their assets and histories stay distinct, a missing permission is visible and disconnecting one integration stops its collection without changing the other.

## Sprint 8.5 · Explore preventive controls and an MCP Gateway

Make the gateway optional. An operator explicitly connects selected clients to approved MCP servers through down bad. Display which connections are covered. Direct connections outside the gateway remain outside its enforcement.

1. Authenticate the user and client. Resolve the workspace, destination, environment and permitted tools.
2. Evaluate the requested action against a versioned policy. Start in observation mode and preview what would be allowed, blocked or sent for approval.
3. Enable enforcement per integration only after owner approval. Bind each approval to the reviewed operation, expire it promptly and reject reuse. Keep restricted operations blocked when authorization cannot be established.
4. Log the decision and outcome without raw arguments or secrets. Provide a tested rollback path and independent controls to disable the integration.

### Security policies as code

Explore a versioned extension to `downbad.yaml`. This example is a proposal and is not supported by the current CLI.

```yaml
security:
  file_integrity: true
  monitor_privilege_changes: true
  monitor_container_security: true
  notifications:
    critical: immediate
    medium: daily_digest
  ai_agents:
    audit_tool_calls: true
    require_approval_for_writes: true
  credentials:
    rotation_reminder_days: 90
```

Validate the policy, show the affected assets and permissions, and preview notification volume before applying. Require explicit consent for new telemetry. Test approval expiry, policy rollback and loss of connectivity with synthetic data.

**Release check.** Run the same policy in observation and enforcement modes. Show what would have changed, capture the approval outcome and confirm an unrelated connection is unaffected. Document recovery if the gateway becomes unavailable.

## Sprint 9 · Recovery readiness, compliance and security reporting

A team should be able to answer “When did we last prove we could restore this service?” and “What evidence do we have for this reporting period?”

- **Recovery inventory.** Track service owners, dependencies, backup coverage, last successful backup, expected recovery time and acceptable data loss. Keep backup freshness and verified restoration as separate indicators.
- **Recovery exercises.** Record an authorized test in an isolated environment. Compare actual restoration time and recovered data age with the agreed targets. Capture evidence, failed steps, follow-up owners and the next exercise date.
- **Reports.** Summarize coverage, finding age, verified fixes, exceptions, incident duration, recovery results and remaining gaps by service and environment. Make date range, time zone, filters and collection gaps visible in exports.
- **Evidence and access.** Restrict exports by role, redact private details and record access. Link each control to dated evidence and identify missing or expired evidence. A report supports an assessment and cannot confer certification.

**Release check.** A recent backup with no restore exercise must show “restore unverified.” A failed exercise should create follow-up work. Verify that a report for one workspace cannot include another workspace’s evidence.

## Sprint 9.5 · Advanced infrastructure management

Start with one reversible, explicitly authorized operation on a test workload. A candidate is adjusting replicas for a nonproduction service within an owner-defined range. Keep inventory and monitoring usable without granting management permissions.

1. Preview the exact environment, affected resource, current value, proposed value, expected impact and recovery plan.
2. Require a dedicated permission and an approval tied to the reviewed change. Cancel the request if the resource has changed or the approval has expired.
3. Execute through an authorized provider integration. Track progress, prevent duplicate execution and verify the resulting state using fresh observations.
4. Record the outcome, provide a reviewed rollback option and open a private incident if recovery requires coordination. Defer unrestricted remote command execution.

**Release check.** Rehearse success, cancellation, stale state, partial failure and rollback on disposable infrastructure. Verify the management feature can be disabled without interrupting monitoring.

## Engineering decisions to discuss

### What to build and what to integrate

| Own in down bad | Integrate or evaluate |
| --- | --- |
| Shared asset identity, ownership, environments and coverage | Agent reports, cloud inventories and Kubernetes metadata |
| Findings, prioritization, exceptions and verified closure | Advisory feeds, GitHub security alerts and Trivy |
| Event grouping, timelines and incident communication | Falco, endpoint tools, provider audit logs and webhooks |
| Permission reviews, approvals and audit history | Identity providers, secret manager metadata and MCP servers |
| Scoped investigation summaries and evidence links | Customer-selected assistants through MCP |
| Policy preview, gateway decisions and recovery workflows | Provider-supported actions with dedicated authorization |

### Proposed event flow

```text
Authorized agent reports and integrations
  → Verify source and workspace, minimize data, deduplicate
  → Normalize observations and link assets, identities and deployments
  → Evaluate rules and update findings
  → Group related evidence for human review
  → Notify owners, investigate, verify fixes and record recovery
```

Keep source time and receipt time so delayed events can be placed correctly. Preserve stable source IDs and version the rules that produced each finding. Support repeat processing without duplicating notifications. Let responders correct groupings. Rules and recorded observations should remain useful when AI is unavailable.

### Architecture and scaling

Keep the existing stack for the first releases. Use synthetic workloads to measure sustained events per second, peak bursts, processing delay, dropped events, query latency, storage cost per workspace and agent overhead. Agree on service targets before choosing new infrastructure.

| Area | Starting point | When to reconsider |
| --- | --- | --- |
| Dashboard and API | React, TypeScript, existing web gateway, Go API and Vercel | Keep interactive reads responsive if background work grows |
| Collection | Existing native Go agent with opt-in modules | Separate collectors only when privileges or resource costs require isolation |
| Processing | Existing scheduler and bounded Go jobs | Evaluate dedicated Go workers when processing delays interfere with checks |
| Event delivery | Durable database-backed work and retries | Evaluate NATS or a managed queue when bursts or replay needs exceed tested capacity |
| Storage | Supabase PostgreSQL for configuration, inventory and findings | Benchmark ClickHouse for high-volume event history if queries or retention costs miss targets |
| Evidence | Store minimal metadata and source references | Evaluate encrypted object storage for approved large artifacts with expiry and access auditing |
| AI | Existing MCP server with narrow, read-only security scopes | Evaluate a separate gateway only for customers who need mediated tool access |

Any new storage or processing service must preserve tenant boundaries, deletion, retention, export controls and recovery procedures. Document migration cost and rollback before adopting it.

### Security lifecycle coverage

Use the [NIST Cybersecurity Framework 2.0](https://www.nist.gov/cyberframework) as a planning lens. These are proposed product capabilities, not a compliance assessment.

| Function | Customer outcome | Evidence to show |
| --- | --- | --- |
| Govern | Define ownership, policies and exceptions | Policy version, owner, approval and review date |
| Identify | Know which assets exist and where coverage is missing | Inventory, dependencies and observation freshness |
| Protect | Limit access and approve sensitive changes | Scoped grants, decisions and revocation history |
| Detect | Recognize meaningful changes and suspicious activity | Dated findings with source links |
| Respond | Investigate, assign work and communicate | Private timeline, decisions and approved updates |
| Recover | Restore a service and verify its condition | Exercise results, recovery timings and follow-up actions |

## Proposed workspace navigation

| Area | Views |
| --- | --- |
| Overview | Dashboard, activity |
| Observability | Monitors, infrastructure, deployments |
| Security | Overview, assets, findings inbox, vulnerabilities, identities, credentials, changes, runtime, AI and MCP, investigations, policies, audit logs |
| Assurance | Recovery exercises, evidence and reports |
| Operations | Incidents, alerts, maintenance, status pages |
| Platform | Developers, integrations, settings |

## Positioning and packaging to test

> Your infrastructure has uptime monitoring. Who’s watching everything else?
>
> Monitor availability, infrastructure, security and AI agents from one place.

**Alternative landing page copy**

> One platform for uptime, infrastructure, security and AI operations.
>
> Know what’s running. Know what’s changing. Know what’s at risk.

Test which message helps a visitor understand the first useful action. Use simulated examples in the demo and describe only verified, shipped capabilities on the live site. Be explicit about the difference between observing activity, recommending a fix and enforcing a policy.

Keep the core agent and essential monitoring open source. Test the following packaging with users before setting prices or limits.

| Tier | Candidate features |
| --- | --- |
| Free | Basic uptime and security checks, short history, public status pages and community skills |
| Pro | Continuous host and container monitoring, longer history, security integrations and AI-assisted investigations |
| Team | Multiple workspaces, centralized policies, approval workflows, audit exports and AI agent governance |

Keep essential safeguards such as access revocation and secure defaults available to everyone.

## Questions for the team

Use these questions to pick a smaller first release. Bring a customer use case, a trade-off and a test that would change the decision. Use synthetic examples in public discussions.

| Decision | Options to compare | Evidence to collect |
| --- | --- | --- |
| Who should we serve first? | A developer with one VPS, a Docker team or a team managing multiple environments | Time to first useful finding and setup abandonment |
| What should the first report prioritize? | Asset coverage, configuration drift or dependency findings | Can a new user identify the next action and its owner? |
| How do we avoid alert fatigue? | Immediate alerts, grouped investigations or a digest | Duplicate rate, acknowledgements and operator corrections |
| What belongs on the host? | Local summaries or selected events sent to the service | CPU, memory, bandwidth and evidence lost through aggregation |
| Which integration comes first? | GitHub, a scanner report or a cloud provider | Customer demand, required permissions and maintenance cost |
| What should assistants be allowed to do? | Read evidence, draft changes or execute approved actions | Scope clarity, cancellation behavior and audit completeness |
| What justifies a new data store? | Keep PostgreSQL, add a queue or separate event analytics | Measured ingestion delay, query latency, recovery effort and cost |
| What should users pay for? | Assets, retained history, advanced integrations or team governance | Interview feedback, operating costs and predictable billing |

**Suggested design exercise.** Give a teammate a synthetic workspace with a healthy site, a stale collector and a package update awaiting verification. Ask them to find the missing coverage, select a priority, assign an owner and explain how they would verify the fix. Record where the interface or evidence leaves them uncertain.

For each decision, add a short note with the proposal, alternatives, owner, evidence, decision date and next experiment. Move accepted work into a sprint and keep rejected ideas available for later review.

## Later · Public status and reliability

- **Custom domains and branding.** Verify domain ownership, provision HTTPS and preview a logo and support link in both themes. Preserve the original page URL.
- **Service groups and regions.** Group related services and let visitors filter by location. Keep page-wide incidents visible across filters.
- **Shareable reliability reports.** Compare monthly availability against a target. Report sample coverage and gaps separately so missing data can’t inflate confidence.
- **Embeddable badge.** Let a team display one service’s health in a README or app and link directly to the status page. Show an unknown state when stale.

## Operator tools

- **Network capacity.** Allow a per-interface speed limit so operators can distinguish high traffic from saturation. Keep unknown capacity neutral.
- **Windows service validation.** Verify reporting across sign-out and reboot on a disposable Windows host.
- **Agent diagnostics.** Show the last successful report, installed version and actionable steps for missing Docker access or delayed private checks.

## Shipped

### Sprint 4.9 · Connect & monitor

One browser decision covers one server and one confirmed public endpoint. The backend waits for telemetry, creates or reuses a private HTTP or TCP check, and links it even after the browser closes. Existing hosts can add coverage directly. Verify the result and timestamp separately from host health. No automatic changes to public pages or alert rules. See [agent integration](https://github.com/shady-labs/downbad-agent/pull/36) and [assistant workflow](https://github.com/shady-labs/downbad-skills/pull/27).

### Sprint 4.8 · Unified onboarding

Start with a specific target and coverage. Return users to their original approval after signup. Verify a server report and an uptime result independently. Reuse checks across hosts and compare incident timing with recent host readings. See [links API](https://github.com/shady-labs/downbad-infra/pull/119), [agent](https://github.com/shady-labs/downbad-agent/pull/35) and [assistant guidance](https://github.com/shady-labs/downbad-skills/pull/26).

The cloud picker accepts local CLI snapshots. Continuous inventory sync, provider roles and cloud posture checks remain separate work. Before building them, validate demand for ongoing discovery, review the minimum permissions and design revocation and retention controls.

- Sprint 4 · [Developer console and AI onboarding](https://github.com/shady-labs/cockblock/pull/19), [scoped REST, read-only MCP, CLI and manual or CI deployment events](https://github.com/shady-labs/cockblock-api/pull/16), diagnostic exports, YAML for public HTTP and TCP monitors, page settings and webhooks, and [seven agent skills](https://github.com/shady-labs/downbad-skills).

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
