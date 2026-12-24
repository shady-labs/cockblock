export function Documentation() {
  return <>
<p>{"Start with a website, a monitored machine, or a public status page. You can set up each one independently."}</p>
<p><a href={"/demo"}>{"Try the demo without an account"}</a>{". Choose "}<strong>{"Simulate outage"}</strong>{", check Alerts and Status Pages, then choose "}<strong>{"Restore API"}</strong>{". The demo uses sample data and sends no requests to your endpoints. Reload to reset your changes."}</p>
<p><a href="/radar">down bad radar</a> shows live public checks from one region. The homepage gateway and radar share the same feed. Visible pages refresh every ten seconds. Each countdown shows the scheduled time. The next worker run can take up to another 30 seconds under normal conditions. Select a service to see response times and automatic outages. Uptime counts successful and slow checks divided by all completed checks in the selected window. Missing history stays blank. New monitors need time to build a full history.</p>
<p>Live shows the latest 24 checks. Choose 24h for hourly averages, 7d for six-hour averages, or 30d and 90d for daily averages. These windows roll back from the snapshot time. Hover, tap or use arrow keys to inspect each interval. The worst result sets its color. Timeouts without a latency count toward availability but do not contribute to average response time. Blank slots have no data.</p>
<nav aria-label={"On this page"}>
<a href={"#account"}>{"Account"}</a>
<a href={"#monitors"}>{"Monitors"}</a>
<a href={"#servers"}>{"Infrastructure"}</a>
<a href={"#private"}>{"Docker and private checks"}</a>
<a href={"#alerts"}>{"Alerts"}</a>
<a href={"#status"}>{"Status pages"}</a>
<a href={"#mcp"}>{"MCP"}</a>
<a href={"#api"}>{"REST API"}</a>
</nav>
<section id={"account"}>
<h2>{"Set up your workspace"}</h2>
<p>{"Open down bad, choose "}<strong>{"Create account"}</strong>{", enter a workspace name and username, and save your passkey. To return, choose "}<strong>{"Sign in"}</strong>{" with that passkey. Use the workspace selector to switch projects."}</p>
<p>{"Press "}<kbd>{"⌘ K"}</kbd>{" or "}<kbd>{"Ctrl K"}</kbd>{" to find an action. On mobile, tap the search icon. The "}<strong>{"⋯"}</strong>{" menu switches between Light and Graphite."}</p>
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
<p>In <a href="/app#infrastructure">Infrastructure → Add server</a>, choose the operating system of the machine you want to monitor and give it a name. You can add <a href="#private">private checks</a> on any platform and enable Docker discovery on Linux or macOS. Choose <strong>Get install command</strong> to continue.</p>
<p>Copy the entire command into the matching terminal on that machine. Treat the command as a password. It works once for 15 minutes. If it expires, remove the waiting entry and add it again. All agents use outbound HTTPS.</p>
<h3>Windows · PowerShell</h3>
<p>Use PowerShell 5.1 or newer on Windows x64 or ARM64. Choose <strong>Run as administrator</strong> to install the service. The command verifies the SHA-256 digest of the unsigned <a href="https://github.com/shady-labs/cockblock-api/releases/tag/agent-v1.1.0">Windows release</a>. Follow your device policy for unsigned software.</p>
<p>The installer registers <strong>down bad Agent</strong> (<code>DownBadAgent</code>) in Windows Services. It runs under the built-in Local Service account, starts at boot and continues after you sign out. It runs without a console window. Reports pause while the machine is asleep or offline.</p>
<p>The service sends CPU, memory, disk usage for the installation volume, aggregate network traffic, OS and kernel version, CPU architecture and core count, and uptime over outbound HTTPS about every 30 seconds. Optional private checks send labels, protocols, results, HTTP status and latency. Their targets stay in the local configuration and install command. The agent opens no inbound ports.</p>
<p>Open <code>services.msc</code> to see the service and its startup settings. In Event Viewer, select <strong>Windows Logs → Application</strong> and filter by <code>DownBadAgent</code> for startup, shutdown and reporting errors. The agent and its private reporting token are in <code>{'%ProgramData%\\DownBadAgent'}</code>. The service has read and execute access there. Administrators can edit the adjacent <code>checks</code> file.</p>
<p>Run the following commands individually in an elevated PowerShell window to inspect, stop, start or uninstall the service.</p>
<pre><code>{'Get-Service -Name DownBadAgent\nStop-Service -Name DownBadAgent\n& "$env:ProgramData\\DownBadAgent\\downbad-agent.exe" start\n& "$env:ProgramData\\DownBadAgent\\downbad-agent.exe" uninstall'}</code></pre>
<p>Stopping the service pauses monitoring until you start it again or reboot. Uninstall removes the service and its local credentials. Delete the agent folder after the command exits. To switch from the older login agent, run <code>{'& "$env:LOCALAPPDATA\\DownBadAgent\\downbad-agent.exe" uninstall'}</code> from the original Windows account, then create a new Windows install command. Keep the old Infrastructure entry if you still need its history.</p>
<h3>macOS · Terminal</h3>
<p>On Intel or Apple silicon, use Terminal without sudo. A LaunchAgent starts monitoring when you sign in. To uninstall, run the following in Terminal.</p>
<pre><code>{'"$HOME/Library/Application Support/DownBadAgent/downbad-agent" uninstall'}</code></pre>
<p>The macOS installer verifies SHA-256 before installing the unsigned <a href="https://github.com/shady-labs/cockblock-api/releases/tag/agent-v1.0.0">macOS release</a>. Keep <code>agent.json</code> private. If login setup fails after enrollment, run the installed agent with <code>start</code> to retry. The host can appear offline when asleep or signed out. After uninstalling either desktop agent, remove the server from Infrastructure to revoke its reporting token and delete its history.</p>
<h3>Linux · Shell</h3>
<p>Use curl and Docker on the target machine. Docker Hub must be reachable. The <a href="/install.sh">installer</a> builds a read-only container with host networking and automatic restart. Disk usage refers to the volume containing <code>~/.overline-disk</code>. Docker administrators can inspect the reporting token.</p>
<h3>Check reports</h3>
<p>{"Return to Infrastructure and select the server. Blocks shows the last 24 reports. CPU, RAM and disk turn purple at 70% and coral at 90%. Yellow means normal. These colors do not change alert settings. Network rates stay gray because the agent does not report link capacity. Switch to Line or select a window up to 90 days. Your browser remembers the chart style. Historical stacks show averages and peak severity. Infrastructure checks for new reports every five seconds while visible and retains the last 60 reports, normally 30 minutes. Check CPU, RAM, disk usage, and inbound and outbound network traffic. Network totals include virtual interfaces, so bridged traffic can be counted twice."}</p>
<h3>{"Read the server state"}</h3>
<ul>
<li><strong>{"Waiting"}</strong>{" means the first report has yet to arrive. Check outbound HTTPS and confirm the agent is running. On Linux use "}<code>{"docker logs overline-agent"}</code>{" to inspect logs."}</li>
<li><strong>{"High usage"}</strong>{" means CPU, memory, or disk reached 90% in the latest sample."}</li>
<li><strong>{"Needs attention"}</strong>{" means a local check, container or collection process needs review. Scroll past the resource charts for details."}</li>
<li><strong>{"Offline"}</strong>{" means reports stopped for over 90 seconds. Check the agent and its network connection. The charts show the last known values."}</li>
</ul>
<p>{"These details stay off your public status page. To retire a Linux server, remove the line marked "}<code>{"# overline-docker"}</code>{" using "}<code>{"crontab -e"}</code>{" if enabled. Stop its agent with "}<code>{"docker rm -f overline-agent"}</code>{", then select "}<strong>{"Remove server"}</strong>{" to revoke the token and erase its history."}</p>
</section>
<section id={"private"}>
<h2>{"Monitor Docker and private services"}</h2>
<p>{"Open "}<a href={"/app#infrastructure"}>{"Infrastructure → Add server"}</a>{" to get the current one-line installer. If you have the original metrics-only agent, stop and remove its container with "}<code>{"docker rm -f overline-agent"}</code>{". Add a new server with the options below, confirm its first report, then retire the old entry when you no longer need its history. Removing an entry deletes its history."}</p>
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
<section id={"mcp"}>
<h2>{"Model Context Protocol (MCP)"}</h2>
<p><strong>{"Planned."}</strong>{" down bad has no hosted MCP server yet. There’s no server URL or setup command for Claude, Cursor or Codex. A request to "}<code>{"/mcp"}</code>{" returns 404. Changing your key won’t fix that."}</p>
<p><a href={"https://modelcontextprotocol.io/docs/getting-started/intro"}>{"MCP"}</a>{" lets AI assistants use tools provided by a connected service. down bad’s first planned tools would let you ask read-only questions such as “Which servers are offline?” or “When did the API start failing?”"}</p>
<h3>{"What can I use today?"}</h3>
<p>{"Explore a "}<a href={"/demo?outage=1#alerts"}>{"simulated outage"}</a>{" without signing in, or use the "}<a href={"#api"}>{"REST API"}</a>{" from a script. Installing the agent collects metrics but does not connect an assistant."}</p>
<p>{"Keep workspace keys, agent tokens and installation commands out of chats and MCP configuration files. We’ll post connection instructions here when the integration is available."}</p>
</section>
<section id={"api"}>
<h2>{"REST API quickstart"}</h2>
<p>{"Check the hosted pilot without a key. This reports whether down bad’s API and worker are online."}</p>
<pre><code>{"curl -fsS https://overline-pilot.vercel.app/health"}</code></pre>
<h3>{"Read your workspace"}</h3>
<p>{"These requests require an existing workspace API key beginning with "}<code>{"ovl_"}</code>{". Passkey signup does not issue a key, and the dashboard cannot create one yet. If you don’t have one, use the "}<a href={"/app"}>{"dashboard"}</a>{"."}</p>
<p>{"Load your key into "}<code>{"OVERLINE_API_KEY"}</code>{" from your secret manager. Set "}<code>{"OVERLINE_URL"}</code>{" to the deployment that issued the key. The example below uses the hosted pilot."}</p>
<pre><code>{"OVERLINE_URL=https://overline-pilot.vercel.app\nprintf 'Authorization: Bearer %s\\n' \"$OVERLINE_API_KEY\" |\n  curl -fsS -H @- \"$OVERLINE_URL/v1/workspace\""}</code></pre>
<p>{"Check that the returned workspace name and slug match yours. To inspect other data, replace "}<code>{"/v1/workspace"}</code>{" with one of these paths."}</p>
<ul>
<li><code>{"/v1/servers"}</code>{" returns server states and recent samples."}</li>
<li><code>{"/v1/monitors?recentChecks=5"}</code>{" includes up to five recent checks per monitor."}</li>
<li><code>{"/v1/incidents"}</code>{" lists workspace incidents."}</li>
<li><code>{"/v1/status-page"}</code>{" returns publishing settings."}</li>
</ul>
<p><strong>{"401 Unauthorized?"}</strong>{" Check that the key is set and belongs to this deployment. An agent token ("}<code>{"ova_"}</code>{") or install code ("}<code>{"ovi_"}</code>{") cannot read workspace data. These examples only read data, but a workspace key also permits changes."}</p>
</section>

  </>;
}
