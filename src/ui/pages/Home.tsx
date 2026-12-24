import { Radar } from './Radar';
import { useEffect } from 'react';
import { Brand } from '../shared/components';
import { Preview, FeatureTrace, ResourceMeters } from './Preview';
import { ThemeButton, useDocumentTheme, usePreferences } from '../shared/preferences';

export default function Home({ radar }: { radar?: string }) {
  useDocumentTheme();
  useEffect(() => {
    try {
      if (localStorage.getItem('overline.theme') === 'light') usePreferences.getState().setTheme('light');
    } catch { /* Keep the default theme. */ }
  }, []);
  return <>

<header className={"top"}><nav className={"wrap"} aria-label={"Main"}>
<Brand />
<div className={"links"}><a href="/radar">radar</a><a href={"/#product"}>{"Features"}</a><a href={"/docs"}>{"Docs"}</a><a href={"/changelog"}>{"Changelog"}</a><a href={"/#faq"}>{"FAQ"}</a></div>
<div className={"access"}><a className="mobile-radar" href="/radar">radar</a><ThemeButton />
<a href={"/app?login"}>{"Sign in"}</a><a className={"button primary"} href={"/app"}>{"Get started ↗"}</a></div>
</nav></header>
<main>{radar ? <Radar path={radar}/> : <>
<section className={"hero"}>
<div className={"wrap split"}>
<div className={"intro"}>
<a className={"release"} href={"/changelog"}><i></i>{"Docker + private checks "}<span>{"↗"}</span></a>
<h1>{"Is it down"}<br />{"or just me?"}<span aria-hidden={"true"}></span></h1>
<p>{"Monitor public APIs, private services and Docker containers. Get a webhook when something breaks and keep users posted on your status page."}</p>
<div className={"cta"}><a className={"button primary"} href={"/app"}>{"Start monitoring ↗"}</a><a className={"button secondary"} href={"/demo"}>{"▷ Try live demo"}</a></div>
<small>{"Try the demo without an account."}</small>
</div>
<Preview />
</div>
</section>
<Radar />
<section className={"wrap block"} id={"product"}>
<span className={"kicker"}>{"Features"}</span>
<h2>{"From probe to public update"}<span>{"."}</span></h2>
<div className={"features"}>
<a href={"/demo#monitors"}><div className={"illustration"}><div className="activity"><FeatureTrace /></div></div><h3>{"Uptime monitoring ↗"}</h3><p>{"Check a website or TCP port, or let a scheduled job send a heartbeat. Inspect the last checks to see when it stopped responding."}</p></a>
<a href={"/demo#infrastructure"}><ResourceMeters /><h3>{"Infrastructure ↗"}</h3><p>{"Track CPU, memory, disk and network usage. See Docker health and check private services from inside your network."}</p></a>
<a href={"/demo#alerts"}><div className={"illustration"}><div className={"notice"}><span className={"brand-mark"}></span><div><b>{"API recovered"}</b><small>{"Webhook delivered · just now"}</small></div><i></i></div></div><h3>{"Alerts ↗"}</h3><p>{"Choose which outages and recoveries reach your webhook. Get a heads-up when server usage hits 90%."}</p></a>
<a href={"/demo#status"}><div className={"illustration"}><div className={"notice"}><i></i><b>{"All services operational"}</b></div></div><h3>{"Status pages ↗"}</h3><p>{"Connect monitors or publish updates entirely by hand. Share a public page with incident history and 90 days of uptime."}</p></a>
</div>
</section>
<section className={"wrap setup"}>
<div><span className={"kicker"}>{"Host agent"}</span><h2>{"One command."}<br />{"Outbound only"}<span>{"."}</span></h2>
<p>{"Choose Windows, macOS or Linux, add your checks and paste the generated command into your terminal. The agent reports over outbound HTTPS."}</p>
<a href={"/docs#servers"}>{"Read the setup guide ↗"}</a></div>
<div className={"terminal"}><div><span>{"Linux · Docker + curl"}</span><span>{"Install preview"}</span></div>
<pre><code><em>{"$"}</em>{" curl -qfsS …/install.sh | \\\n  OVERLINE_URL='…' \\\n  OVERLINE_CODE='••••••••' sh\n\n"}<em>{"✓"}</em>{" Agent started\n"}<em>{"✓"}</em>{" Reporting to down bad"}</code></pre>
<a href={"/app#infrastructure"}>{"Get your install command ↗"}</a></div>
</section>
<section className={"wrap block questions"} id={"faq"}><div><span className={"kicker"}>{"FAQ"}</span><h2>{"Good to know"}<span>{"."}</span></h2></div>
<div>
<details><summary>{"Can I try it without an account?"}</summary><p>{"Yes. The "}<a href={"/demo"}>{"live demo"}</a>{" runs in your browser with simulated checks, servers and deliveries. Changes disappear on reload. Use a passkey to create a real workspace."}</p></details>
<details><summary>{"Do I need a domain or a health endpoint?"}</summary><p>{"No. A TCP check can test a public IP and port directly. For HTTP checks, choose a URL that returns a successful response. Use the agent for private IPs and localhost."}</p></details>
<details><summary>{"Can I publish a status page without monitors?"}</summary><p>{"Yes. Add components, set their status and post updates manually. You can connect a monitor whenever you’re ready."}</p></details>
<details><summary>{"What does the agent need?"}</summary><p>{"Windows runs a service at boot. macOS starts the agent at login. Linux uses curl and Docker, with cron for container discovery. All platforms need outbound HTTPS. "}<a href={"/docs#private"}>{"See requirements ↗"}</a></p></details>
<details><summary>{"Can I connect an AI assistant?"}</summary><p>{"MCP support is planned. Scripts can already use the REST API with a workspace key. "}<a href={"/docs#mcp"}>{"MCP and API docs ↗"}</a></p></details>
<details><summary>{"What can visitors see?"}</summary><p>{"Your public page shows published components and public incidents. Server metrics, container names and private checks stay in your workspace unless you share them."}</p></details>
</div>
</section>
<section className={"wrap closing"}><h2>{"Ready to run your first check?"}</h2><div className={"cta"}><a className={"button primary"} href={"/app"}>{"Create workspace ↗"}</a><a className={"button secondary"} href={"/demo"}>{"Try live demo"}</a></div></section>
</>}</main>
<footer className={"wrap"}><Brand /><a href="/radar">radar</a><a href={"/docs"}>{"Documentation"}</a><a href={"/docs#mcp"}>{"MCP & API"}</a><a href={"/changelog"}>{"Changelog"}</a><a href={"/app?login"}>{"Sign in"}</a></footer>

  </>;
}
