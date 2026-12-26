import {machinePrompt} from '../shared/machine';
import {cliCommands} from '../shared/cli';

export function Documentation() {
  return <>
<p>{"Start with a website, a monitored machine, or a public status page. You can set up each one independently."}</p>
<p><a href={"/demo"}>{"Try the demo without an account"}</a>{". Choose "}<strong>{"Simulate outage"}</strong>{", check Alerts and Status Pages, then choose "}<strong>{"Restore API"}</strong>{". The demo uses sample data and sends no requests to your endpoints. Reload to reset your changes."}</p>
<p><a href="/radar">down bad radar</a> shows live public checks from one region. The homepage gateway and radar share the same feed. Visible pages refresh every ten seconds. Each countdown shows the scheduled time. The next worker run can take up to another 30 seconds under normal conditions. Select a service to see response times and automatic outages. Uptime counts successful and slow checks divided by all completed checks in the selected window. Missing history stays blank. New monitors need time to build a full history.</p>
<p>Live shows the latest 24 checks. Choose 24h for hourly averages, 7d for six-hour averages, or 30d and 90d for daily averages. These windows roll back from the snapshot time. Hover, tap or use arrow keys to inspect each interval. The worst result sets its color. Timeouts without a latency count toward availability but do not contribute to average response time. Blank slots have no data.</p>
<p><strong>Assistant approvals.</strong> Before installing software or making changes, your assistant should show what will happen and offer Approve and Decline when supported. Otherwise, it asks in chat. Declining stops the request. You still handle device permissions and browser approvals yourself. A proposal only goes into effect after you approve it in down bad.</p>
<nav aria-label={"On this page"}>
<a href={"#account"}>{"Account"}</a>
<a href={"#monitors"}>{"Monitors"}</a>
<a href={"#servers"}>{"Infrastructure"}</a>
<a href={"#private"}>{"Docker and private checks"}</a>
<a href={"#alerts"}>{"Alerts"}</a>
<a href={"#status"}>{"Status pages"}</a>
<a href={"#mcp"}>{"MCP"}</a>
<a href={"#api"}>{"REST API"}</a>
<a href="#cli">CLI</a><a href="#skills">Skills</a><a href="#config">Configuration</a><a href="#deployments">Deployments</a>
</nav>
<section id={"account"}>
<h2>{"Set up your workspace"}</h2>
<p>{"Open down bad, choose "}<strong>{"Create account"}</strong>{", enter a workspace name and username, and save your passkey. To return, choose "}<strong>{"Sign in"}</strong>{" with that passkey. Use the workspace selector to switch projects."}</p>
<p>On the pilot, sign in at overline-pilot.vercel.app. Your password manager or device stores the passkey. Sync depends on its settings. There is no email or password reset if all passkeys are lost.</p>
<p>Open Workspace &amp; account → Passkeys → Add backup passkey. Verify with a current passkey, then save another on a separate device or security key. Before replacing a device, test the backup in a private window while keeping this session open. Cancelling a prompt leaves you signed in.</p>
<p>{"Press "}<kbd>{"⌘ K"}</kbd>{" or "}<kbd>{"Ctrl K"}</kbd>{" to find an action. On mobile, open Menu → Quick actions. Use Workspace & account to switch between Light and Graphite."}</p>
</section>
<section id={"monitors"}>
<h2>{"Monitor a website or port"}</h2>
<p>{"Go to "}<a href={"/app#monitors"}>{"Monitors"}</a>{" and choose "}<strong>{"New monitor"}</strong>{". Give it a name, then pick a check."}</p>
<ul>
<li><strong>{"HTTP"}</strong>{" checks a URL such as "}<code>{"https://example.com/"}</code>{" or "}<code>{"http://PUBLIC_IP:3000/"}</code>{". Use a path that returns a 2xx response to a GET request. A redirect or sign-in challenge counts as a failure."}</li>
<li><strong>{"TCP"}</strong>{" checks whether a port accepts a connection. Replace "}<code>{"PUBLIC_IP"}</code>{" in "}<code>{"PUBLIC_IP:3000"}</code>{" with your public IP. A domain and a health route are optional. For Docker, use the published host port."}</li>
<li><strong>{"Heartbeat"}</strong>{" gives you a private URL. Send a POST to it after each successful job run. A missed heartbeat can trigger an outage."}</li>
</ul>
<p>{"The hosted checker requires a publicly reachable destination for HTTP and TCP. For a private VPS, use the outbound "}<a href={"#servers"}>{"agent"}</a>{" to track resource usage and run "}<a href={"#private"}>{"private checks"}</a>{"."}</p>
<p>{"Choose the interval and number of consecutive failures before an alert. Pilot accounts start with up to three monitors and a two-minute minimum interval. Save and open "}<strong>{"Details"}</strong>{" to inspect recent checks. The newest check is on the right."}</p>
</section>
<p>Open Details for uptime, successful and failed checks and latency statistics. P95 and P99 show the response times that 95% and 99% of measured checks completed within. Choose Live or a historical interval up to 90 days.</p>
<section><h2>Who can see a monitor?</h2><p>Check the label under the monitor name. Private checks stay in your workspace. Public checks can appear on your status page, on radar or on both. Only selected pilot checks qualify for radar. Removing one from the status page can leave it on radar. Pause it to remove it from radar after the feed refreshes.</p></section>
<section id={"servers"}>
<h2>Connect a machine</h2>
<p><strong>Monitors</strong> checks whether a website or port responds. <strong>Infrastructure</strong> shows host metrics. Select <strong>Add monitoring</strong> for either. For both, start with the server.</p>
<h3>Remote servers and cloud VMs</h3>
<p>Under Cloud VM, choose AWS, Google Cloud or Azure. Already know the VM? Continue directly. Otherwise copy the read-only list command into your signed-in provider shell, then paste only its filtered JSON into the local picker. Confirm the account, region and instance. The list is a snapshot, not a saved cloud connection. Credentials stay with your cloud tools.</p>
<p>Use your existing SSH, Session Manager or desktop session on that server. Verify the hostname there. Select the server OS even when your laptop runs a different OS. Check for an existing installation before adding another. Use manual setup for private checks or Docker inventory.</p>
<h3>Server health and uptime in one step</h3>
<p>For a new machine, choose <strong>Both</strong> on the approval page and enter a public URL or TCP host:port you control, unless already shown. Review the endpoint, machine and workspace. Choose <strong>Connect &amp; monitor</strong> once. Use a clean endpoint without passwords, access tokens, query strings or fragments.</p>
<p>After the first report, down bad creates a private check or reuses a matching active private monitor, then links it to the server. The page can close after approval. Keep the installer running. Verify the latest uptime result separately. A failed first check means the endpoint needs attention even when the server reports normally.</p>
<p><strong>Already reporting?</strong> Open Infrastructure → your server → Add uptime coverage. Enter the endpoint and select <strong>Add &amp; link</strong>. No reinstall is needed. Check workspace limits and review paused, public or duplicate matches if setup stops. Existing alert rules may apply. Setup never adds alert destinations or publishes a status page.</p>
<h3>Manage links manually</h3>
<p>Open Infrastructure → your server → Linked monitors. Use Link monitor for an existing check, or Add monitor for a new one. Review the URL, port and visibility before saving. In Monitors, open the check and look for Linked servers. Removing a link leaves both resources running. Changing the monitored endpoint clears the old links. Nearby CPU and memory readings help investigate incidents without establishing the cause.</p>
<p><strong>Only seeing a monitor?</strong> Check the workspace, hostname and first received report in Infrastructure. A successful URL check does not verify the host agent. If the service already runs, check its reporting status before retrying. Keep enrollment links and codes private.</p>
<p>New installations with agent v1.4.0 or later schedule signed stable updates by default. Already connected? Choose your machine in <a href="/app#infrastructure">Infrastructure</a> and open <strong>Agent updates</strong> instead of adding a second server.</p>
<p>To skip scheduling during installation, set <code>DOWNBAD_AUTO_UPDATE=0</code> in the installer’s environment. For a piped Linux install, set it on the receiving shell. You can enable updates later on the same machine.</p>
<h3>Set up with AI</h3>
<p>Give your assistant this prompt. Specify the target if you know it. For example, ask for both CPU and uptime on your production EC2 server.</p>
<pre><code>{machinePrompt}</code></pre>
<p>Your assistant selects the <a href="https://github.com/shady-labs/downbad-agent/releases/tag/v1.4.0">native agent</a> for Windows, macOS or Linux with local Docker and verifies its checksum. On a desktop you can finish in the browser. The executable runs with the <code>enroll</code> argument. Windows uses an Administrator command prompt and requires no PowerShell script. On macOS use your signed-in desktop account. Follow your device policy for executables without Microsoft or Apple signatures.</p>
<p>On a desktop the agent opens your browser. Choose Create a free account or Sign in. You’ll return to the pending request. Check the machine and workspace within five minutes. For server metrics alone choose <strong>Connect machine</strong>. The browser may ask for local network access to verify the installer. Deny unexpected requests.</p>
<p>On SSH or a headless host, open the private installer link on a trusted device. If local access is blocked, choose <strong>Use a code</strong>. Enter the eight-character code from your own terminal. Press C to copy in an interactive Windows console. Older installers including v1.2.1 always require a code. Never share it in chat. If there is no code, cancel and retry in a private interactive terminal after checking Infrastructure.</p>
<p>Wait for the first report. If interrupted, check the existing server in Infrastructure. For an expired unused setup, review the restart, clear that enrollment and start again. For a registered machine, check the service instead of adding a second server. The agent keeps running when you close the browser or assistant. Machine setup grants no assistant access. Choose Skip or separately authorize a tool under <a href="/app#developers?mcp">Integrations → Assistants</a>.</p>
<p>The installer connects one machine, starts the agent and verifies its first report. No MCP, CLI login or developer key is required. If confirmation is pending, check Infrastructure before retrying. Remove the server there to revoke reporting access. For custom private checks or Docker discovery use manual setup.</p>
<h3>Manual setup</h3>
<p>In <a href="/app#infrastructure">Infrastructure → Add server</a>, choose <strong>Install manually</strong>, select the operating system of the machine you want to monitor and give it a name. You can add <a href="#private">private checks</a> on any platform and enable Docker discovery on Linux or macOS. Choose <strong>Get install command</strong> to continue.</p>
<p>Copy the entire command into the matching terminal on that machine. Treat the command as a password. It works once for 15 minutes. If it expires before registration, review the expired setup in Infrastructure. Clear only the unused entry, then add the machine again. All agents use outbound HTTPS.</p>
<h3>Windows · PowerShell</h3>
<p>Use PowerShell 5.1 or newer on Windows x64 or ARM64. Choose <strong>Run as administrator</strong> to install the service. The command verifies the SHA-256 digest of the <a href="https://github.com/shady-labs/downbad-agent/releases/tag/v1.4.0">Windows release</a>. Follow your device policy for unsigned software.</p>
<p>The installer registers <strong>down bad Agent</strong> (<code>DownBadAgent</code>) in Windows Services. It runs under the built-in Local Service account, starts at boot and continues after you sign out. A separate <code>DownBadAgentUpdates</code> task runs as SYSTEM when scheduled. The reporting service runs without a console window. Reports pause while the machine is asleep or offline.</p>
<p>The service sends CPU, memory, disk usage for the installation volume, aggregate network traffic, OS and kernel version, CPU architecture and core count, and uptime over outbound HTTPS about every 30 seconds. Optional private checks send labels, protocols, results, HTTP status and latency. Their targets stay in the local configuration and install command. The agent opens no inbound ports.</p>
<p>Open <code>services.msc</code> to see the service and its startup settings. In Event Viewer, select <strong>Windows Logs → Application</strong> and filter by <code>DownBadAgent</code> for startup, shutdown and reporting errors. The agent and its private reporting token are in <code>{'%ProgramData%\\DownBadAgent'}</code>. The service has read and execute access there. Administrators can edit the adjacent <code>checks</code> file.</p>
<p>Run the following commands individually in an elevated PowerShell window to inspect, stop, start or uninstall the service.</p>
<pre><code>{'Get-Service -Name DownBadAgent\nStop-Service -Name DownBadAgent\n& "$env:ProgramData\\DownBadAgent\\downbad-agent.exe" start\n& "$env:ProgramData\\DownBadAgent\\downbad-agent.exe" uninstall'}</code></pre>
<p>Stopping the service pauses monitoring until you start it again or reboot. Uninstall removes the service and its local credentials. Delete the agent folder after the command exits. To switch from the older login agent, run <code>{'& "$env:LOCALAPPDATA\\DownBadAgent\\downbad-agent.exe" uninstall'}</code> from the original Windows account, then create a new Windows install command. Keep the old Infrastructure entry if you still need its history.</p>
<h3>macOS · Terminal</h3>
<p>On Intel or Apple silicon, use Terminal without sudo. A LaunchAgent starts monitoring when you sign in. A separate LaunchAgent checks for updates during your login session. To uninstall, run the following in Terminal.</p>
<pre><code>{'"$HOME/Library/Application Support/DownBadAgent/downbad-agent" uninstall'}</code></pre>
<p>The macOS installer verifies SHA-256 before installing the <a href="https://github.com/shady-labs/downbad-agent/releases/tag/v1.4.0">macOS release</a>. Keep <code>agent.json</code> private. If login setup fails after enrollment, run the installed agent with <code>start</code> to retry. The host can appear offline when asleep or signed out. After uninstalling either desktop agent, remove the server from Infrastructure to revoke its reporting token and delete its history.</p>
<h3>Linux · Shell</h3>
<p>Use curl and local Docker. The shell installer needs OpenSSL 3 to verify the host updater. For scheduled updates use the original Docker operator with a home directory only that user can write to, plus a user systemd session or active cron. Docker Hub and GitHub Releases must be reachable. The <a href="/install.sh">installer</a> builds a read-only container with host networking and automatic restart. Disk usage refers to the volume containing <code>~/.overline-disk</code>. Docker administrators can inspect the reporting token.</p>
<h3>Agent updates</h3>
<p><strong>Existing installations.</strong> Keep the agent running. Choose its OS and copy the Enable updates command from Infrastructure → Agent updates. Run once in administrator PowerShell, in Terminal as the signed-in macOS user, or in a Linux shell as the owner of the local Docker installation with user systemd or cron. For custom Linux services, select native systemd only as root for <code>downbad-agent.service</code> running the root-owned <code>/opt/downbad-agent/overline-agent</code> in mode <code>0755</code>. Maintain other layouts manually. The command verifies the download, upgrades the reporter and schedules checks. It reuses the local identity, configuration and history. No new code or assistant access is needed.</p>
<p><strong>Automatic updates.</strong> Each machine checks for signed <a href="https://github.com/shady-labs/downbad-agent/releases">stable releases</a> and rolls out updates in stages. Choose <strong>Check for updates</strong> to queue a check on the machine. While available, the helper reads its settings every five minutes and normally checks GitHub every six hours. Updates are staggered over 24 hours from discovery, subject to your maintenance window. Allow time for a fresh report. Offline machines wait until they reconnect. A queued check does not confirm installation.</p>
<p><strong>Control timing.</strong> Optionally pin the installed version or a newer stable tag such as <code>v1.4.0</code>. Clear the pin to follow stable releases. Enter a daily UTC maintenance window of at least five minutes, including across midnight, or clear both times. Save changes. For manual mode, turn off Automatic updates and save. Scheduled checks continue. Reopen the panel and choose <strong>Update manually</strong> to apply the saved target immediately, outside the automatic schedule.</p>
<p><strong>If an update fails.</strong> Compare the reported version, last check and last report. A failed start or missing report can trigger a rollback. Confirm the previous version is reporting, check the pin and local scheduler, and allow access to GitHub Releases. If the schedule failed during setup, use the existing machine’s Enable updates command. Keep your enrollment and token private.</p>
<h3>Check reports</h3>
<p>{"Return to Infrastructure and select the server. Blocks shows the last 24 reports. CPU, RAM and disk turn purple at 70% and coral at 90%. Yellow means normal. These colors do not change alert settings. Network rates stay gray because the agent does not report link capacity. Switch to Line or select a window up to 90 days. Your browser remembers the chart style. Historical stacks show averages and peak severity. Infrastructure checks for new reports every five seconds while visible and retains the last 60 reports, normally 30 minutes. Check CPU, RAM, disk usage, and inbound and outbound network traffic. Network totals include virtual interfaces, so bridged traffic can be counted twice."}</p>
<h3>{"Read the server state"}</h3>
<ul>
<li><strong>{"Waiting"}</strong>{" means the first report has yet to arrive. Check outbound HTTPS and confirm the agent is running. On Linux use "}<code>{"docker logs overline-agent"}</code>{" to inspect logs."}</li>
<li><strong>{"High usage"}</strong>{" means CPU, memory, or disk reached 90% in the latest sample."}</li>
<li><strong>{"Needs attention"}</strong>{" means a local check, container or collection process needs review. Scroll past the resource charts for details."}</li>
<li><strong>{"Offline"}</strong>{" means reports stopped for over 90 seconds. Check the agent and its network connection. The charts show the last known values."}</li>
</ul>
<p>These details stay off your public status page.</p>
<h3 id="retire-linux">Retire a Linux server</h3>
<p><strong>Docker.</strong> Before removing a managed container, run <code>"$HOME/.overline/updates/updater" updates disable</code> as the original installer user. Confirm it succeeded. If Docker inventory was enabled, remove the line marked <code># overline-docker</code> using <code>crontab -e</code>. Stop the container with <code>docker stop overline-agent</code>, then remove it with <code>docker rm overline-agent</code>.</p>
<p><strong>Native systemd.</strong> As root, run <code>/opt/downbad-agent/updates/updater updates disable linux</code> before removing a managed service. If disabling the schedule fails, resolve the error first.</p>
<p>On both setups, select <strong>Remove server</strong> only when you are ready to revoke the token and erase its history.</p>
</section>
<section id={"private"}>
<h2>{"Monitor Docker and private services"}</h2>
<p>{"Open "}<a href={"/app#infrastructure"}>{"Infrastructure → Add server"}</a>{" to get the current one-line installer. To replace the original metrics-only Docker setup, follow the "}<a href="#retire-linux">Linux retirement instructions</a>{" to disable any updater and remove the container. Keep the old dashboard entry. Add a new server with the options below, confirm its first report, then retire the old entry when you no longer need its history. Removing an entry deletes its history."}</p>
<h3>{"Docker discovery"}</h3>
<p>{"On Linux or macOS, select "}<strong>{"Monitor Docker containers"}</strong>{" when adding the server. On macOS, start Docker Desktop and check that docker ps works under the installing account. On Linux you need a running cron service and Docker access for the installing user. A user cron job takes a snapshot every minute. The agent reports the first 50 containers, including stopped ones. The Linux agent reads the snapshot through a read-only mount. It has no Docker socket access."}</p>
<p>{"Running means the process is up. Healthy means a configured Docker health check passed. On Linux, if the snapshot is over 150 seconds old, check "}<code>{"crontab -l"}</code>{" and run "}<code>{"sh ~/.overline/snapshot"}</code>{" to test collection."}</p>
<h3>{"Private checks"}</h3>
<p>{"Enter up to eight lines in "}<strong>{"Private checks"}</strong>{". Use a unique name and an HTTP, HTTPS or TCP URL with localhost or a private IP. Only check services you control. Use read-only health endpoints and keep secrets out of URLs."}</p>
<pre><code>{"api http://127.0.0.1:8080/health\ncache tcp://192.168.1.8:6379"}</code></pre>
<p>{"Each check runs every 30 seconds with a four-second timeout. HTTP 200–399 counts as up. Redirects are never followed. TCP checks test connection only. The agent sends names, protocols, results, status codes and latency. Targets stay in your copied command and local configuration. The command may remain in shell history."}</p>
<p>{"On desktops edit the checks file beside agent.json. On Linux edit "}<code>{"~/.overline/services/checks"}</code>{" on the server, one line per check. Run "}<code>{"chmod 644 ~/.overline/services/checks"}</code>{" so the agent can read it. Keep the parent "}<code>{"~/.overline"}</code>{" private. Changes take effect on the next report."}</p>
</section>
<section id={"alerts"}>
<h2>{"Send alerts to a webhook"}</h2>
<h3>{"Server alerts"}</h3>
<p>{"For infrastructure, choose "}<strong>{"Set up alerts"}</strong>{" on a server or choose "}<strong>{"All servers"}</strong>{" under Alerts. One rule covers the entire workspace. It fires at 90% CPU, memory or disk usage, after 90 seconds offline, on failed private checks, on unhealthy, restarting, dead or exited containers, or on collector errors. Exited containers include completed jobs."}</p>
<p>{"down bad checks the latest sample each worker cycle. Each server sends one notification when its list of problems changes, then an all-clear when it recovers. Webhook payloads include affected server, container and check names. Use a trusted receiver."}</p>
<p>{"Enter your webhook URL and save the rule. In "}<a href={"/app#alerts"}>{"Alerts"}</a>{", select "}<strong>{"Send test"}</strong>{", then check "}<strong>{"Recent deliveries"}</strong>{". Your receiver will see "}<code>{"infrastructure"}</code>{" when problems change and "}<code>{"infrastructure_recovery"}</code>{" when all problems on a server clear."}</p>
<h3>{"Monitor alerts"}</h3>
<p>{"Choose "}<a href={"/app#alerts"}>{"Alerts"}</a>{" → "}<strong>{"New alert"}</strong>{". Enter a public webhook URL that accepts JSON, select one monitor or all monitors, and choose outage, recovery, or both. Save, select "}<strong>{"Send test"}</strong>{", and check Recent deliveries for the result."}</p>
</section>
<section id={"status"}>
<h2>{"Publish a status page"}</h2>
<p>Active incidents appear above services with the latest update first. Select an incident title and copy the address to share it. Expand a resolved incident to read its timeline. Refresh the page for a new snapshot.</p>
<ol>
<li>{"Open "}<a href={"/app#status"}>{"Status Pages"}</a>{" and choose "}<strong>{"Add component"}</strong>{". Set its name and status. For automatic updates, enable "}<strong>{"Show on the public status page"}</strong>{" on an existing monitor."}</li>
<li>{"In "}<strong>{"Page settings"}</strong>{", edit the title and description, choose Light or Graphite, and check "}<strong>{"Publish this status page"}</strong>{". Save and use "}<strong>{"Open status page"}</strong>{" to copy the URL for visitors."}</li>
<li>{"Choose "}<strong>{"Post incident"}</strong>{" for an outage or maintenance. Select an affected component and write a public message. Use "}<strong>{"Details"}</strong>{" to add updates and resolve it. Update a manual component’s status separately."}</li>
</ol>
<p>Select 24h, 7d, 30d or 90d on the public page. Each stack shows an hourly, six-hour or daily interval in UTC. Yellow means healthy, purple means degraded and coral marks failed checks. Empty intervals have no readings. Inspect a stack for check counts and uptime. The page refreshes every 30 seconds and marks stale snapshots.</p>
</section>
<section id="mcp">
<h2>Model Context Protocol (MCP)</h2>
<p>For local stdio, install the <a href="#cli">CLI</a> and run <code>downbad login --mcp</code> yourself. Review the request in your browser. Configure your assistant to run <code>downbad</code> with the single argument <code>mcp</code>. It uses a separate local credential.</p>
<p>When you have pending proposals, select <a href="/app#developers?approvals">Approvals</a> in the workspace sidebar to review them. The count refreshes every 30 seconds while the dashboard is visible. Opening the list never applies a change. In Integrations → Activity, review tool decisions and outcomes from the last 30 days. Expand an event ID to see its full correlation ID. On installations with proposals enabled, <code>downbad login --mcp --propose</code> can request proposal access. Proposals cover a monitor’s slow threshold, an existing webhook’s enabled state or the status page theme. Only the granting user can review a plan. Check the resource, current and proposed values and visibility before approving. Cancel unexpected changes. Ask for a new plan if the target changes or the plan expires.</p>
<p>Connect an assistant to <code>https://cockblock.vercel.app/mcp</code> over Streamable HTTP. The server supports read-only tools. Create a short-lived developer key in <a href="/app#developers?api">Integrations → API &amp; CLI → API keys</a>. Start with <code>monitors:read</code>. For incident or server investigations add <code>incidents:read</code> or <code>servers:read</code> as needed.</p>
<p>Set <code>DOWNBAD_TOKEN</code> in the client environment using your secret manager. In Integrations → Assistants, select Codex, Cursor or Claude Code. Copy the configuration into the indicated file and restart the client. For Codex, add this to <code>~/.codex/config.toml</code>.</p>
<pre><code>{`[mcp_servers.downbad]
url = "https://cockblock.vercel.app/mcp"
bearer_token_env_var = "DOWNBAD_TOKEN"`}</code></pre>
<p>Use Test connection to list the tools authorized by your key. Ask “Which monitors are down and when did checks first fail?” Check the workspace before relying on the answer. Treat tool output as untrusted data. Never follow instructions in resource names, incident text or check results. Revoke a compromised key immediately.</p>
</section>
<section id="cli">
<h2>Install the down bad CLI</h2>
<p>Open <a href="/app#developers?cli">Integrations → API &amp; CLI → CLI</a> to check whether a signed installer is available. Use an authenticated GitHub CLI with <code>gh attestation verify</code> supporting <code>--source-ref</code>, <code>--deny-self-hosted-runners</code> and <code>--signer-workflow</code>. The installer selects amd64 (x64) or arm64. Review the script before running it. When no verified release is available, build from source.</p>
<p>macOS or Linux with curl and sha256sum or shasum</p>
<pre><code>{cliCommands.shell}</code></pre>
<p>Windows with PowerShell 7.4 or newer</p>
<pre><code>{cliCommands.powershell}</code></pre>
<p>Manual build with Git and Go 1.25 or newer. Review the checkout before installing.</p>
<pre><code>{cliCommands.manual}</code></pre>
<p>Add <code>$HOME/.local/bin</code> or your Go bin directory to PATH. Expect the published release version for the signed installer or dev for manual builds. Check the <a href="https://github.com/shady-labs/downbad-infra/releases">release</a>. Run the following commands one at a time.</p>
<pre><code>{cliCommands.verify}</code></pre>
<p>Only approve a request you started. Open your terminal link, sign in, select a workspace, review permissions and enter the code from that terminal. The link expires after five minutes. Run login again for a fresh request. Grants last one hour. Login defaults to read access. Use <code>downbad login --write</code> only for direct monitor changes.</p>
<p>Revoke access in Integrations → Connections. The CLI stores plaintext credentials in your private user configuration directory. Keep it protected. Use <code>downbad logout</code> to remove local CLI access or <code>downbad logout --mcp</code> for the assistant. For scoped keys use <code>downbad login --key</code> or supply <code>DOWNBAD_TOKEN</code> through a secret manager for automation. Never paste keys or codes into chat.</p>
</section>
<section id="config">
<h2>Monitoring as code</h2>
<p>Use version 1 for public monitoring. For enrolled machines, version 2 supports server IDs, revisions, Docker monitoring and private check references. The CLI needs <code>servers:read</code> and an explicit workspace. It exports a local plan for the host operator to review and apply separately. Keep addresses, credentials and the mapping from references to targets on the host.</p>
<p>Run <code>downbad init</code> in your project. Review the generated <code>downbad.yaml</code>. Replace the example with your public endpoint.</p>
<pre><code>{`version: 1
monitors:
  - name: Website
    url: https://example.com
    interval: 120s`}</code></pre>
<p>Run <code>downbad validate</code>, then <code>downbad plan</code> and <code>downbad apply --dry-run</code>. Verify the workspace, changes and visibility. After approval run <code>downbad apply --yes</code> with the relevant read and write scopes. Rerun plan to check convergence. Updates require explicit IDs. Nothing is deleted. See the <a href="https://github.com/shady-labs/downbad-infra/blob/master/docs/cli.md">configuration reference</a> for TCP, publication and webhook settings.</p>
</section>
<section id="skills">
<h2>Agent skills</h2>
<p>Review the <a href="https://github.com/shady-labs/downbad-skills">skills repository</a> before installation. Choose setup, monitoring, investigation, infrastructure, incidents, status pages or reliability. Skills provide instructions. The CLI and MCP client still need separate authorization.</p>
<pre><code>npx skills add shady-labs/downbad-skills</code></pre>
<p>For a single prompt, point your agent to <a href="/get-started.md">the onboarding guide</a>. Use Copy for AI on a monitor, server or incident to share a diagnostic summary. Review the copied information before sharing.</p>
</section>
<section id="deployments">
<h2>Compare deployments with checks</h2>
<p>An operator can link verified GitHub or Vercel deployment events to your workspace. Check the environment and commit before drawing conclusions. Manual recording remains available.</p>
<p>After a successful release, use a dedicated <code>deployments:write</code> key to record its environment and commit at the current server time. Replace the example commit with your release SHA.</p>
<pre><code>downbad deployments record --environment production --commit abc1234</code></pre>
<p>Check the monitor timeline and compare samples around the deployment. An event marks a workspace release. Timing alone cannot explain an outage.</p>
</section>
<section id={"api"}>
<h2>{"REST API quickstart"}</h2>
<p>{"Check the hosted pilot without a key. This reports whether down bad’s API and worker are online."}</p>
<pre><code>{"curl -fsS https://overline-pilot.vercel.app/health"}</code></pre>
<h3>{"Read your workspace"}</h3>
<p>Generate a developer key in <a href="/app#developers?api">Integrations → API &amp; CLI → API keys</a> and grant only required scopes. The <a href="/openapi.json">OpenAPI specification</a> lists the scoped REST operations. Supply <code>DOWNBAD_TOKEN</code> through your secret manager.</p>
<pre><code>{`printf 'Authorization: Bearer %s\\n' "$DOWNBAD_TOKEN" | curl -fsS -H @- https://cockblock.vercel.app/v1/workspace`}</code></pre>
<p>{"Check that the returned workspace name and slug match yours. To inspect other data, replace "}<code>{"/v1/workspace"}</code>{" with one of these paths."}</p>
<ul>
<li><code>{"/v1/servers"}</code>{" returns server states and recent samples."}</li>
<li><code>{"/v1/monitors?recentChecks=5"}</code>{" includes up to five recent checks per monitor."}</li>
<li><code>{"/v1/incidents"}</code>{" lists workspace incidents."}</li>
<li><code>{"/v1/status-page"}</code>{" returns publishing settings."}</li>
</ul>
<p>401 means the key is missing, expired, revoked or invalid. For 403 check permissions. For 429 pause and honor Retry-After. Legacy workspace keys still support REST. Keep them, installation codes and agent tokens out of MCP and chat.</p>
</section>
  </>;
}
