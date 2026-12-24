export function Documentation() {
  return <>
<p>{"Start with a website, a Linux server, or a public status page. You can set up each one independently."}</p>
<p><a href={"/demo"}>{"Try the demo without an account"}</a>{". Choose "}<strong>{"Simulate outage"}</strong>{", check Alerts and Status Pages, then choose "}<strong>{"Restore API"}</strong>{". The demo uses sample data and sends no requests to your endpoints. Reload to reset your changes."}</p>
<nav aria-label={"On this page"}>
<a href={"#account"}>{"Account"}</a>
<a href={"#monitors"}>{"Monitors"}</a>
<a href={"#servers"}>{"Linux servers"}</a>
<a href={"#private"}>{"Docker and private checks"}</a>
<a href={"#alerts"}>{"Alerts"}</a>
<a href={"#status"}>{"Status pages"}</a>
<a href={"#mcp"}>{"MCP"}</a>
<a href={"#api"}>{"REST API"}</a>
</nav>
<section id={"account"}>
<h2>{"Set up your workspace"}</h2>
<p>{"Open Down Bad, choose "}<strong>{"Create account"}</strong>{", enter a workspace name and username, and save your passkey. To return, choose "}<strong>{"Sign in"}</strong>{" with that passkey. Use the workspace selector to switch projects."}</p>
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
<p>{"The hosted checker requires a publicly reachable destination for HTTP and TCP. For a private VPS, use the outbound "}<a href={"#servers"}>{"Linux agent"}</a>{" to track resource usage and run "}<a href={"#private"}>{"private checks"}</a>{"."}</p>
<p>{"Choose the interval and number of consecutive failures before an alert. Pilot accounts start with up to three monitors and a two-minute minimum interval. Save and open "}<strong>{"Details"}</strong>{" to inspect recent checks. The newest check is on the right."}</p>
</section>
<section id={"servers"}>
<h2>{"Connect a Linux server"}</h2>
<p>{"You need a Linux server with curl, permission to run Docker, and outbound access to Down Bad and Docker Hub. No domain or inbound monitoring port is required."}</p>
<ol>
<li>{"In "}<a href={"/app#infrastructure"}>{"Infrastructure"}</a>{" (Servers on mobile), choose "}<strong>{"Add server"}</strong>{". Enter a name, optionally enable Docker monitoring or add "}<a href={"#private"}>{"private checks"}</a>{", then choose "}<strong>{"Get install command"}</strong>{"."}</li>
<li>{"Choose "}<strong>{"Copy command"}</strong>{" and paste it into a terminal on the server. Keep it private. The code works once and expires in 15 minutes. If it expires or you lose it, remove the waiting server and add it again."}</li>
<li>{"Wait for Docker to build and start the agent. The first build can take a few minutes. You can "}<a href={"/install.sh"}>{"inspect the installer"}</a>{" before running it."}</li>
</ol>
<p>{"The installer creates an empty "}<code>{"~/.overline-disk"}</code>{" directory to measure its filesystem. It runs "}<code>{"overline-agent"}</code>{" with host networking and automatic restart. Docker administrators can inspect the reporting token."}</p>
<p>{"Return to Infrastructure and select the server. The dashboard refreshes every 20 seconds and retains the last 60 reports, normally 30 minutes. Check CPU, RAM, disk usage, and combined network traffic. Network totals include virtual interfaces, so bridged traffic can be counted twice."}</p>
<h3>{"Read the server state"}</h3>
<ul>
<li><strong>{"Waiting"}</strong>{" means the first report has yet to arrive. Check "}<code>{"docker logs overline-agent"}</code>{" and outbound HTTPS connectivity."}</li>
<li><strong>{"High usage"}</strong>{" means CPU, memory, or disk reached 90% in the latest sample."}</li>
<li><strong>{"Needs attention"}</strong>{" means a local check, container or collection process needs review. Scroll past the resource charts for details."}</li>
<li><strong>{"Offline"}</strong>{" means reports stopped for over 90 seconds. Check the agent and its network connection. The charts show the last known values."}</li>
</ul>
<p>{"These details stay off your public status page. To retire a server, remove the line marked "}<code>{"# overline-docker"}</code>{" using "}<code>{"crontab -e"}</code>{" if enabled. Stop its agent with "}<code>{"docker rm -f overline-agent"}</code>{", then select "}<strong>{"Remove server"}</strong>{" to revoke the token and erase its history."}</p>
</section>
<section id={"private"}>
<h2>{"Monitor Docker and private services"}</h2>
<p>{"Open "}<a href={"/app#infrastructure"}>{"Infrastructure → Add server"}</a>{" to get the current one-line installer. If you have the original metrics-only agent, stop and remove its container with "}<code>{"docker rm -f overline-agent"}</code>{". Add a new server with the options below, confirm its first report, then retire the old entry when you no longer need its history. Removing an entry deletes its history."}</p>
<h3>{"Docker discovery"}</h3>
<p>{"Select "}<strong>{"Monitor Docker containers"}</strong>{" when adding the server. You need a running cron service and Docker access for the installing user. A user cron job takes a snapshot every minute. The agent reports the first 50 containers, including stopped ones. The agent reads the snapshot through a read-only mount. It has no Docker socket access."}</p>
<p>{"Running means the process is up. Healthy means a configured Docker health check passed. If the snapshot is over 150 seconds old, check "}<code>{"crontab -l"}</code>{" and run "}<code>{"sh ~/.overline/snapshot"}</code>{" to test collection."}</p>
<h3>{"Private checks"}</h3>
<p>{"Enter up to eight lines in "}<strong>{"Private checks"}</strong>{". Use a unique name and an HTTP, HTTPS or TCP URL with localhost or a private IP. Only check services you control. Use read-only health endpoints and keep secrets out of URLs."}</p>
<pre><code>{"api http://127.0.0.1:8080/health\ncache tcp://192.168.1.8:6379"}</code></pre>
<p>{"Each check runs every 30 seconds with a four-second timeout. HTTP 200–399 counts as up. Redirects are never followed. TCP checks test connection only. The agent sends names, protocols, results, status codes and latency. Targets stay in your copied command and local configuration. The command may remain in shell history."}</p>
<p>{"To change checks later, edit "}<code>{"~/.overline/services/checks"}</code>{" on the server, one line per check. Run "}<code>{"chmod 644 ~/.overline/services/checks"}</code>{" so the agent can read it. Keep the parent "}<code>{"~/.overline"}</code>{" private. Changes take effect on the next report."}</p>
</section>
<section id={"alerts"}>
<h2>{"Send alerts to a webhook"}</h2>
<h3>{"Server alerts"}</h3>
<p>{"For infrastructure, choose "}<strong>{"Set up alerts"}</strong>{" on a server or choose "}<strong>{"All servers"}</strong>{" under Alerts. One rule covers the entire workspace. It fires at 90% CPU, memory or disk usage, after 90 seconds offline, on failed private checks, on unhealthy, restarting, dead or exited containers, or on collector errors. Exited containers include completed jobs."}</p>
<p>{"Down Bad checks the latest sample each worker cycle. Each server sends one notification when its list of problems changes, then an all-clear when it recovers. Webhook payloads include affected server, container and check names. Use a trusted receiver."}</p>
<p>{"Enter your webhook URL and save the rule. In "}<a href={"/app#alerts"}>{"Alerts"}</a>{", select "}<strong>{"Send test"}</strong>{", then check "}<strong>{"Recent deliveries"}</strong>{". Your receiver will see "}<code>{"infrastructure"}</code>{" when problems change and "}<code>{"infrastructure_recovery"}</code>{" when all problems on a server clear."}</p>
<h3>{"Monitor alerts"}</h3>
<p>{"Choose "}<a href={"/app#alerts"}>{"Alerts"}</a>{" → "}<strong>{"New alert"}</strong>{". Enter a public webhook URL that accepts JSON, select one monitor or all monitors, and choose outage, recovery, or both. Save, select "}<strong>{"Send test"}</strong>{", and check Recent deliveries for the result."}</p>
</section>
<section id={"status"}>
<h2>{"Publish a status page"}</h2>
<ol>
<li>{"Open "}<a href={"/app#status"}>{"Status Pages"}</a>{" and choose "}<strong>{"Add component"}</strong>{". Set its name and status. For automatic updates, enable "}<strong>{"Show on the public status page"}</strong>{" on an existing monitor."}</li>
<li>{"In "}<strong>{"Page settings"}</strong>{", edit the title and description, choose Light or Graphite, and check "}<strong>{"Publish this status page"}</strong>{". Save and use "}<strong>{"Open status page"}</strong>{" to copy the URL for visitors."}</li>
<li>{"Choose "}<strong>{"Post incident"}</strong>{" for an outage or maintenance. Select an affected component and write a public message. Use "}<strong>{"Details"}</strong>{" to add updates and resolve it. Update a manual component’s status separately."}</li>
</ol>
<p>{"Published monitors show daily uptime. Hover, tap, or use the arrow keys to inspect a UTC day. Gaps mean no completed checks. The overall percentage uses all completed samples from the last 90 days."}</p>
</section>
<section id={"mcp"}>
<h2>{"Model Context Protocol (MCP)"}</h2>
<p><strong>{"Planned."}</strong>{" Down Bad has no hosted MCP server yet. There’s no server URL or setup command for Claude, Cursor or Codex. A request to "}<code>{"/mcp"}</code>{" returns 404. Changing your key won’t fix that."}</p>
<p><a href={"https://modelcontextprotocol.io/docs/getting-started/intro"}>{"MCP"}</a>{" lets AI assistants use tools provided by a connected service. Down Bad’s first planned tools would let you ask read-only questions such as “Which servers are offline?” or “When did the API start failing?”"}</p>
<h3>{"What can I use today?"}</h3>
<p>{"Explore a "}<a href={"/demo?outage=1#alerts"}>{"simulated outage"}</a>{" without signing in, or use the "}<a href={"#api"}>{"REST API"}</a>{" from a script. Installing the Linux agent collects metrics but does not connect an assistant."}</p>
<p>{"Keep workspace keys, agent tokens and installation commands out of chats and MCP configuration files. We’ll post connection instructions here when the integration is available."}</p>
</section>
<section id={"api"}>
<h2>{"REST API quickstart"}</h2>
<p>{"Check the hosted pilot without a key. This reports whether Down Bad’s API and worker are online."}</p>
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
