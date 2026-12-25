import { useState } from 'react';

const flows = [
  {label: 'Set up', prompt: 'Set up down bad monitoring for this project. Fetch https://cockblock.vercel.app/get-started.md and follow it. Show me the plan before making changes.', steps: ['Found a website and a public API.', 'Plan: 2 private checks every 120s. No public changes.', 'Ready for review. Apply these checks?']},
  {
    label: 'Monitor this PC',
    prompt: 'Help me monitor this Windows PC privately. Follow the Windows section of https://cockblock.vercel.app/get-started.md and skip project setup. Explain any browser action and wait for my explicit permission first. I’ll open https://cockblock.vercel.app/app#infrastructure, choose my workspace and run the one-time command in PowerShell as Administrator. Never read or request the command. Help me verify DownBadAgent and the first dashboard report. If interrupted, state the last confirmed step.',
    steps: [
      'You open Infrastructure and select the workspace.',
      'You run the Windows command locally as Administrator.',
      'DownBadAgent is running. Waiting for the first report.',
      'First report received for this PC in Infrastructure.',
    ],
  },
  {label: 'Investigate', prompt: 'Use down bad MCP to check failing monitors, recent deployments and incident timelines. Separate evidence from hypotheses.', steps: ['Gateway · 3 failed checks since 14:32 UTC.', 'Production deploy · 14:29 UTC. Other checks normal.', 'Inspect the gateway logs next. Cause unconfirmed.']},
  {label: 'Report', prompt: 'Use down bad MCP to summarize reliability for the last 7 days. Include P95, downtime and missing coverage for each monitor.', steps: ['Website · 5,040 completed checks · 7 days.', '5,038 passing · 99.96% availability · P95 182 ms.', '2 failures. Exact downtime between polls is unknown.']},
];

export function AgentSetup() {
  const [index, select] = useState(0);
  const [step, advance] = useState(0);
  const [notice, announce] = useState('');
  const flow = flows[index];
  return <section className="wrap setup ai-setup" id="ai" aria-label="Set up with AI">
    <div><span className="kicker">CLI / MCP / skills</span>
      <h2>Give your agent<br />the next check<span>.</span></h2>
      <p>Pick a task. Copy the prompt into your coding assistant or step through an example here. Investigations and reports need a connected workspace.</p>
      <div className="agent-tasks">{flows.map((item, i) => <button key={item.label} className={'button '+(i === index ? 'primary' : 'secondary')}
        aria-pressed={i === index} onClick={() => {select(i); advance(0); announce('');}}>{item.label}</button>)}</div>
      {flow.label === 'Monitor this PC' ?
        <p>Open <a href="/app#infrastructure">Infrastructure ↗</a> yourself. Choose your workspace, then Add server → Windows. Run the one-time command in PowerShell as Administrator. Keep it out of chat.</p> :
        <p><a href="/docs#mcp">Connect MCP ↗</a> · <a href="/demo#developers">Try Developers ↗</a></p>}
    </div>
    <div className="terminal">
      <div><span>Agent prompt</span><span>Simulated demo</span></div>
      <pre><code>{flow.prompt}</code></pre>
      <ol aria-live="polite">{flow.steps.slice(0,step).map(line => <li key={line}>{line}</li>)}</ol>
      <footer className="agent-tasks">
        <button className="button primary" onClick={async () => {
          try { await navigator.clipboard.writeText(flow.prompt); announce('Copied'); }
          catch { announce('Select prompt to copy'); }
        }}>Copy prompt</button>
        <button className="button secondary" onClick={() => advance((step+1) % (flow.steps.length+1))}>
          {step === 0 ? 'Run example ▷' : step === flow.steps.length ? 'Reset' : 'Next step →'}
        </button>
      </footer><small role="status">{notice}</small>
    </div>
  </section>;
}
