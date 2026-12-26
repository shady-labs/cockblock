export function Changelog() {
  return <>
<p>{"What’s new in down bad"}</p>
<section>
<h2>One approval for server health and uptime</h2>
<p>Choose Both during enrollment and review the endpoint. Connect &amp; monitor links a private uptime check automatically once the server reports. Already connected? Use Add uptime coverage on your server. <a href="/docs#servers">How it works →</a></p>
</section>
<section>
<h2>See uptime and server health together</h2>
<p>Choose Add monitoring to start with a website, a server, a cloud VM or Docker. New here? Create your account from the approval page and return to the same request. Once the server reports, link an uptime check to compare failures with recent CPU and memory readings. <a href="/docs#servers">Connect a server →</a></p>
</section>
<section>
<h2>Manage agent updates</h2>
<p>Agent v1.4.0 · New machines install signed stable updates automatically. For older machines, run one verified command from Infrastructure → Agent updates. Review the running version, schedule updates or switch to manual. <a href="/docs#servers">See update options →</a></p>
</section>
<section>
<h2>Updated machine downloads</h2>
<p>Agent v1.3.2 · Windows, macOS and Linux downloads now use Go 1.27.5. Existing machines keep their installed version. <a href="/docs#servers">Review setup →</a></p>
</section>
<section>
<h2>Workspace setup and backup access</h2>
<p>Dec 26, 2026 · Dashboard · Optional</p>
<p>Start with a website, machine or status page. Add a backup passkey under Workspace &amp; account before replacing your device. <a href="/docs#account">See setup steps →</a></p>
</section>
<section>
<h2>Check machine setup progress</h2>
<p>Agent v1.3.1 · New installs include clearer Windows errors and retry temporary connection failures. Existing agents stay on their installed version.</p>
<p>Incomplete Docker and private checks now show gaps in coverage. <a href="/docs#servers">Review machine setup →</a></p>
</section>
<section>
<h2>Connect a machine</h2>
<p>Dec 26, 2026 · Agent v1.3.0 · Existing installs need no changes. <a href="/docs#servers">Machine guide →</a></p>
<p>Review the machine and workspace in your browser. Compatible desktop installers can verify locally. Use a private code on remote hosts. After the first report, open Infrastructure or connect an AI assistant separately.</p>
</section>
<section>
<h2>Browser connections</h2>
<p>Connect the latest CLI or a local MCP client to one workspace. Review permissions, revoke connections and inspect assistant activity from <a href="/app#developers">Integrations</a>. API &amp; CLI → CLI checks installer availability for your platform.</p>
</section>
<section>
<h2>Assistant setup</h2>
<p>Connect a coding assistant with scoped read access, manage monitoring from the CLI and compare deployments with checks. Try the <a href="/#ai">interactive example</a> or open <a href="/app#developers">Integrations</a>.</p>
</section>
<section>
<h2>Monitor analytics and server history</h2>
<p>Inspect individual stacks across down bad. Monitor details include P95 and P99 latency. Infrastructure separates incoming and outgoing traffic and stores numeric trends for up to 90 days. Public status pages refresh in place and support four uptime windows.</p>
</section>
<section>
<h2>radar history</h2>
<p>Start with the latest 24 checks or switch to hourly, six-hour and daily history. Inspect a stack for latency, uptime and check count.</p>
</section>
<section>
<h2>Live gateway</h2>
<p>The homepage graph follows the real down bad gateway. The radar page shows how old each reading is and when the next check is due.</p>
</section>
<section>
<h2>Monitor visibility</h2>
<p>Look under each monitor name to see whether it is private, on the status page, on public radar or on both.</p>
</section>
<section>
<h2>down bad radar</h2>
<p>Follow ten live endpoints on <a href="/radar">radar</a>. Compare uptime across four time windows, then open a service to see the last 24 checks and recent outages.</p>
</section>
<section>
<h2>Stacked graphs</h2>
<p>Infrastructure opens with the last 24 samples. Each stack keeps its health color. Yellow means normal, purple means warning and coral means critical. Network rates stay gray. Monitor history and public uptime use the same blocks, with warning colors for interruptions.</p>
</section>
<section>
<h2>Public incident timelines</h2>
<p>See active incidents first, share an incident by its title and expand past updates. Service charts still show 90 days of uptime in UTC.</p>
</section>
<section>
<h2>Windows and macOS agents</h2>
<p>Choose your target OS in <a href="/app#infrastructure">Infrastructure</a>. Copy a PowerShell, Mac Terminal or Linux shell command. Windows runs a service at boot. macOS starts at login. All platforms support private checks. Docker inventory is available on Linux and macOS. <a href="/docs#servers">Installation guide ↗</a></p>
</section>
<section>
<h2>{"Explore down bad without signing up"}</h2>
<p>{"Switch themes on the "}<a href={"/"}>{"homepage"}</a>{" or open the "}<a href={"/demo"}>{"interactive demo"}</a>{". Simulate an API outage, follow the alert and preview a status page. The demo runs locally in your browser and resets on reload."}</p>
</section>
<section>
<h2>{"Docker, private checks and server alerts"}</h2>
<p>{"Open "}<a href={"/app#infrastructure"}>{"Infrastructure"}</a>{" and choose "}<strong>{"Add server"}</strong>{" to enable Docker discovery and set up private HTTP, HTTPS or TCP checks. Results appear alongside your resource charts."}</p>
<p>{"In "}<a href={"/app#alerts"}>{"Alerts"}</a>{", choose "}<strong>{"All servers"}</strong>{" for webhook notifications about high usage, offline servers, failed checks, container problems and recovery."}</p>
<p>{"Existing agents keep reporting host metrics. "}<a href={"/docs#private"}>{"Install the updated agent"}</a>{" to see containers and private checks. Docker discovery requires cron."}</p>
</section>
<section>
<h2>{"Install the agent with one command"}</h2>
<p>{"Choose "}<strong>{"Add server"}</strong>{" in "}<a href={"/app#infrastructure"}>{"Infrastructure"}</a>{" and paste the command into your Linux terminal. Each install code works once and expires after 15 minutes. "}<a href={"/docs#servers"}>{"Setup guide →"}</a></p>
</section>
<section>
<h2>{"Linux server monitoring"}</h2>
<p>{"Connect a Linux VPS from "}<a href={"/app#infrastructure"}>{"Infrastructure"}</a>{". The new agent reports CPU, memory, disk and network activity every 30 seconds. Select a server to inspect its recent history, uptime and kernel version."}</p>
<p>{"High usage and offline badges help you spot servers that need attention. "}<a href={"/docs#servers"}>{"Connect your first server →"}</a></p>
</section>
<section>
<h2>{"Faster navigation and uptime charts"}</h2>
<p>{"Use "}<kbd>{"⌘ K"}</kbd>{" or "}<kbd>{"Ctrl K"}</kbd>{" for quick actions. Collapse the sidebar on desktop or switch sections from the bottom navigation on mobile. Monitoring now shows recent check traces and public pages include interactive 90-day uptime charts."}</p>
</section>
<section>
<h2>{"Standalone status pages"}</h2>
<p>{"Publish manual components, incidents and maintenance updates. You can also link monitors to automate status changes. Choose Light or Graphite independently for your workspace and public page. "}<a href={"/docs#status"}>{"Set up a page →"}</a></p>
</section>

  </>;
}
