import {machinePrompt} from '../shared/machine';
import { useEffect, useRef, useState } from 'react';
import { ActionForm, field } from '../shared/components';
import { Dropdown, Input, Option } from '../shared/controls';
import { explorerPaths, inspectDeveloperApi, type Request } from '../shared/http';

export function Snippet({code}: {code: string}) {
  const [notice, setNotice] = useState('');
  return <div className="dev-code">
    <pre><code>{code}</code></pre>
    <button className="button secondary compact" onClick={async () => {
      try { await navigator.clipboard.writeText(code); setNotice('Copied'); }
      catch { setNotice('Select the text to copy manually.'); }
    }}>Copy</button>
    <small role="status">{notice}</small>
  </div>;
}

function ReadTest({api, demo, path}: {api: Request; demo: boolean; path: string}) {
  const [result, setResult] = useState<string>();
  const controller = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const mcp = path === '/mcp';
  return <>
    <ActionForm label={mcp ? 'Test connection' : 'Send request'} submit={async form => {
      setResult(undefined);
      const token = field(form, 'token').trim();
      if (input.current) input.current.value = '';
      controller.current = new AbortController();
      const {signal} = controller.current;
      const data = demo ? mcp ? {tools:['get_workspace_health','list_monitors','get_monitor_history','list_checks','list_incidents','get_incident']} : await api(path.slice(3))
        : await inspectDeveloperApi(path, token, signal);
      if (!signal.aborted) setResult(JSON.stringify(data, null, 2));
    }}>
      {demo ? <p className="hint">Simulated response · no credentials required</p> :
        <label>Developer key for this request<Input ref={input} type="password" name="token" required
          placeholder="dbk_…" autoComplete="off" spellCheck={false} /></label>}
    </ActionForm>
    {result && <div><p role="status">{demo ? 'Demo' : 'Connected'} · {mcp ? 'Available tools' : 'Response'}</p>
      <pre className="dev-response" tabIndex={0}>{result}</pre></div>}
  </>;
}

export function Explorer({api, demo}: {api: Request; demo: boolean}) {
  const [path, setPath] = useState<string>(explorerPaths[0]);
  return <section className="card card-body dev-tools"><h2>API explorer</h2>
    <p>Try a read using your key’s permissions. <a href="/openapi.json">OpenAPI ↗</a></p>
    <label>Endpoint<Dropdown value={path} onValueChange={setPath}>
      {explorerPaths.map(value => <Option key={value} value={value}>GET {value}</Option>)}
    </Dropdown></label>
    <p className="hint">{path === '/v1/workspace' ? 'Any developer key' :
      'Requires '+({'status-page':'status',webhooks:'alerts',deliveries:'alerts'}[path.split('/')[2]] ?? path.split('/')[2])+':read'}</p>
    <Snippet key={'curl'+path} code={'curl -fsS -H "Authorization: Bearer $DOWNBAD_TOKEN" '+location.origin+path}/>
    <ReadTest key={path} api={api} demo={demo} path={path}/>
  </section>;
}

export function MCP({api, demo}: {api: Request; demo: boolean}) {
  const [expanded, setExpanded]=useState(false);
  const [client, setClient] = useState('Codex');
  const url = location.origin+'/mcp';
  const code = client === 'Codex'
    ? '[mcp_servers.downbad]\nurl = "'+url+'"\nbearer_token_env_var = "DOWNBAD_TOKEN"'
    : JSON.stringify({mcpServers:{downbad:{url, ...(client === 'Claude Code' ? {type:'http'} : {}),
        headers:{Authorization:'Bearer '+(client === 'Claude Code' ? '${DOWNBAD_TOKEN}' : '${env:DOWNBAD_TOKEN}')}}}},null,2);
  return <div className={expanded?'dev-grid':'assistant-intro'}>
    <section className="card card-body dev-tools"><h2>Connect an assistant</h2>
      <p>MCP lets an assistant read the workspace data you allow. Machine monitoring works independently.</p>
      <label>Which client do you use?<Dropdown value={client} onValueChange={setClient}>
        {['Codex', 'Claude Code', 'Cursor'].map(value => <Option key={value} value={value}>{value}</Option>)}
      </Dropdown></label>
      {!expanded ? <div className="actions">
        <button className="button primary" onClick={()=>setExpanded(true)}>Show {client} setup</button>
        <a className="button quiet" href="#infrastructure">Add server</a>
      </div> : <>
      <p>Install the <a href="#developers?cli">CLI</a>. Run this command yourself and review access in your browser.</p>
      <Snippet code="downbad login --mcp"/>
      <p>In {client}, set the local MCP executable to <code>downbad</code> with <code>mcp</code> as its only argument.</p>
      <a href="/docs#mcp">MCP setup guide ↗</a></>}
    </section>
    {expanded && <section className="card card-body dev-tools"><h2>Verify in {client}</h2>
      <p>Ask about a monitor you know and compare its status with the <a href="#monitors">monitor list</a>.</p>
      <Snippet code="Which monitors are failing? Compare the last hour of checks and identify any gaps in the data."/>
      <details><summary>Alternative · Hosted HTTP</summary>
        <div className="dev-tools">
          <p>Give {client} a <a href="#developers?api">read-only key</a> through <code>DOWNBAD_TOKEN</code>. Keep it out of chat and source control.</p>
          <strong>{client === 'Codex' ? '~/.codex/config.toml' : client === 'Cursor' ? '~/.cursor/mcp.json' : '.mcp.json'}</strong>
          <Snippet key={client} code={code}/>
          <p>List tools available to this key at <code>{url}</code>.</p>
          <ReadTest key={client} api={api} demo={demo} path="/mcp"/>
        </div>
      </details>
    </section>}
  </div>;
}

const guides = () => ({
  Skills: [
    ['Agent skills', 'Skills are optional instructions. Installing one does not grant workspace access. Review the instructions before installation.',
      'npx skills add shady-labs/downbad-skills', 'skills'],
    ['Set up with AI', 'Copy this prompt into your assistant. Review the proposed changes before granting access.',
      machinePrompt, 'skills'],
    ['Monitor a project', 'Review the proposed checks before applying them.',
      'Monitor this project using https://cockblock.vercel.app/get-started.md. Show the plan first.', 'skills'],
  ],
  'Monitoring as code': [
    ['downbad.yaml', 'Start with this example. Replace the URL and keep credentials outside version control.',
      'version: 1\nmonitors:\n  - name: Website\n    url: https://example.com\n    interval: 120s', 'config'],
    ['Preview changes', 'Confirm the workspace and review target replacements before running downbad apply --yes. Grant monitors:read to plan and monitors:write to apply changes.',
      'downbad validate\ndownbad plan\ndownbad apply --dry-run', 'config'],
  ],
} as const);
export function Guide({section}: {section: keyof ReturnType<typeof guides>}) {
  return <div className="dev-grid">{guides()[section].map(([title, text, code, anchor]) =>
    <section className="card card-body dev-tools" key={title}><h2>{title}</h2>
      <p>{text}</p><Snippet code={code}/><a href={'/docs#'+anchor}>Read the guide ↗</a>
    </section>)}</div>;
}
