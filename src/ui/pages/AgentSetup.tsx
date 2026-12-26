import {machinePrompt} from '../shared/machine';
import { useEffect, useState } from 'react';

const flows = [
  {
    label: 'Set up monitoring',
    prompt: machinePrompt,
    steps: [
      'Which target? This computer, a remote server, a website or a project?',
      'AWS · api-prod · server health and website uptime. Review the plan before installation.',
      'Review the host, workspace and endpoint. Choose Connect & monitor.',
      'Agent running. Waiting for the first report.',
      'First report received. Uptime monitor linked. First check passed.',
    ],
  },
  {label: 'Monitor a project', prompt: 'Monitor this project using https://cockblock.vercel.app/get-started.md. Show the plan first.', steps: ['Found a website and a public API.', 'Plan: 2 private checks every 120s. No public changes.', 'Ready for review. Apply these checks?']},
  {label: 'Investigate', prompt: 'Use down bad MCP in read-only mode to check failing monitors, recent deployments and incident timelines. Separate evidence from hypotheses.', steps: ['Gateway · 3 failed checks since 14:32 UTC.', 'Production deploy · 14:29 UTC. Other checks normal.', 'Inspect the gateway logs next. Cause unconfirmed.']},
  {label: 'Report', prompt: 'Use down bad MCP in read-only mode to summarize reliability for the last 7 days. Include P95, downtime and missing coverage for each monitor.', steps: ['Website · 5,040 completed checks · 7 days.', '5,038 passing · 99.96% availability · P95 182 ms.', '2 failures. Exact downtime between polls is unknown.']},
];

export function AgentSetup() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const [index, select] = useState(0);
  const [step, advance] = useState(0);
  const [notice, announce] = useState('');
  const flow = flows[index];
  return <section className="wrap setup ai-setup" id="ai" aria-label="Set up with AI">
    <div><span className="kicker">Set up with AI</span>
      <h2>Choose what<br />to monitor<span>.</span></h2>
      <p>Pick a task. Copy the prompt into your coding assistant or step through an example here. Investigations and reports need a connected workspace.</p>
      <div className="agent-tasks">{flows.map((item, i) => <button disabled={!ready} key={item.label} className={'button '+(i === index ? 'primary' : 'secondary')}
        aria-pressed={i === index} onClick={() => {select(i); advance(0); announce('');}}>{item.label}</button>)}</div>
      {flow.prompt === machinePrompt ?
        <p>Choose a local or remote target. For server metrics, confirm the host, then approve in your browser. The agent installs signed stable updates automatically. No MCP needed. <a href="/docs#servers">How it works ↗</a></p> :
        <p><a href="/docs#mcp">Connect MCP ↗</a> · <a href="/demo#developers">Try Integrations ↗</a></p>}
    </div>
    <div className="terminal">
      <div><span>Assistant prompt</span><span>Simulated demo</span></div>
      <pre><code>{flow.prompt}</code></pre>
      <ol aria-live="polite">{flow.steps.slice(0,step).map(line => <li key={line}>{line}</li>)}</ol>
      <footer className="agent-tasks">
        <button disabled={!ready} className="button primary" onClick={async () => {
          try { await navigator.clipboard.writeText(flow.prompt); announce('Copied'); }
          catch { announce('Select prompt to copy'); }
        }}>Copy prompt</button>
        <button disabled={!ready} className="button secondary" onClick={() => advance((step+1) % (flow.steps.length+1))}>
          {step === 0 ? 'Run example ▷' : step === flow.steps.length ? 'Reset' : 'Next step →'}
        </button>
      </footer><small role="status">{notice}</small>
    </div>
  </section>;
}
