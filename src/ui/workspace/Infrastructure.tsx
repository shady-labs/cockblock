import {AgentUpdates} from './AgentUpdates';
import { MachineSetup, ServerProgress } from './MachineSetup';
import {DiagnosticCopy} from './DiagnosticCopy';
import {serverReport} from './diagnostics';
import { Input, Textarea } from '../shared/controls';
import { useCallback, useEffect, useState } from 'react';
import { ActionForm, CopyValue, Heading, Loading, Modal, Pill, field, time } from '../shared/components';
import type { List, Server } from '../shared/contracts';
import { ServerMetrics } from './ServerMetrics';
import { AlertForm } from './Alerts';
import { installOptions, installCommand, systems, suggestedSystem, type System } from './installation';
import { useResource } from '../shared/useResource';
import type { FeatureProps } from './resources';

type Dialog = 'add' | 'alert' | { name: string; command: string; system: System };

export default function Infrastructure({ api, workspace, demo, revision, command, consumeCommand }: FeatureProps) {
  const load = useCallback((signal: AbortSignal) => api<List<Server>>('/servers', 'GET', undefined, signal), [api]);
  const { data, error, refresh } = useResource(load, revision, 5000);
  const [system, setSystem] = useState<System>(() => suggestedSystem(navigator.platform));
  const [selection, setSelection] = useState(()=>new URLSearchParams(location.hash.split('?')[1]).get('server'));
  const [dialog, setDialog] = useState<Dialog>();
  useEffect(() => {
    if (command === 'add-server') {
      setDialog('add');
      consumeCommand?.();
    }
  }, [command, consumeCommand]);
  const [updates, manage] = useState<{workspace:string; id:string; name:string}>();
  const [remove, confirm] = useState<{workspace:string; id:string; name:string}>();
  const [search, find] = useState('');
  const close = () => { setDialog(undefined); confirm(undefined); manage(undefined); };
  const servers = data?.items ?? [];
  const selected = servers.find(server => server.id === selection) ?? servers[0];
  const matching = servers.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));
  const valid = remove && !error && remove.workspace === workspace &&
    servers.some(server => server.id === remove.id && server.name === remove.name);
  useEffect(() => {
    if (remove && !valid) confirm(undefined);
  }, [remove, valid]);
  useEffect(() => {
    if (selected && selected.id !== selection) setSelection(selected.id);
  }, [selected, selection]);
  const match = updates && !dialog && !error && updates.workspace === workspace &&
    selected?.id === updates.id && selected.name === updates.name;
  useEffect(() => {
    if (updates && !match) manage(undefined);
  }, [updates,match]);
  const sample = selected?.history.at(-1);
  return <>
    <Heading title="Infrastructure" description={servers.length?servers.length+' machines · '+servers.filter(s=>s.state==='online').length+' online':'Connect a Windows, macOS or Linux machine.'}>
      <button className="button primary" onClick={() => setDialog('add')}>Add server</button>
    </Heading>
    {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    {!data && !error && <Loading inline label="Loading infrastructure…" />}
    {data && !selected && <p className="hint">Install the down bad agent to track CPU, memory, disk and network traffic.</p>}
    {selected && <section className="server-console" aria-label="Server telemetry">
      <div className="server-picker">
        {servers.length > 4 && <Input aria-label="Find server" placeholder="Find server" value={search} onChange={e => find(e.target.value)}/>}
        <select className="console-input" aria-label="Select server" value={selected.id} onChange={e=>{setSelection(e.target.value);find('');}}>
          {!matching.includes(selected) && <option value={selected.id}>{selected.name}</option>}
          {matching.map(s=><option key={s.id} value={s.id}>{s.name} · {s.state}</option>)}
        </select>
        {!matching.length && <small>No matching servers</small>}
      </div>
      <div className="server-tabs"  role="tablist" aria-label="Servers" onKeyDown={event => {
        const index = servers.findIndex(server => server.id === selected.id);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? servers.length - 1
          : event.key === 'ArrowLeft' ? (index + servers.length - 1) % servers.length
          : event.key === 'ArrowRight' ? (index + 1) % servers.length : undefined;
        if (next === undefined) return;
        event.preventDefault();
        setSelection(servers[next].id);
        event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
      }}>
        {servers.map(server => <button type="button" role="tab" id={'server-tab-' + server.id} key={server.id}
          aria-selected={selected.id === server.id} aria-controls="server-telemetry"
          tabIndex={selected.id === server.id ? 0 : -1} onClick={() => setSelection(server.id)}>
          {server.name}<Pill state={server.state} />
        </button>)}
      </div>
      <div id="server-telemetry" role="tabpanel" aria-labelledby={'server-tab-' + selected.id}>
        <header className="server-heading">
          <div><h2 className="selected-server">{selected.name}</h2>{sample && <p className="hint">Last agent report {time(sample.time)}</p>}</div>
          <div className="actions">
            <button className="button secondary compact" onClick={() => setDialog('alert')}>Alert on all servers</button>
            {(sample || selected.agent) && <button className="button secondary compact" disabled={!!error}
              onClick={()=>manage({workspace,id:selected.id,name:selected.name})}>
              Agent updates{selected.agent?.state==='available' ? ' · Available' :
                selected.agent?.state==='failed' ? ' · Failed' : selected.agent?.state==='rolled_back' ? ' · Rolled back' : ''}
            </button>}
            <details><summary>Manage server</summary>
              <DiagnosticCopy report={serverReport(selected)}/>
              <button className="button quiet compact" onClick={() => confirm({workspace,id:selected.id,name:selected.name})}>Remove server</button>
            </details></div>
        </header>
        {sample ? <ServerMetrics api={demo?undefined:api} server={selected.id} sample={sample} history={selected.history}
          live={!error && selected.state !== 'offline'} /> : <ServerProgress server={selected} api={api} refresh={refresh} />}
      </div>
    </section>}
    {dialog === 'add' && <Modal title={demo ? 'Add simulated server' : 'Add server'} close={close}>
      <MachineSetup demo={demo}><ActionForm label={demo ? 'Add server' : 'Get install command'} close={close} submit={async form => {
        const options = installOptions(form);
        const result = await api<Server>('/servers', 'POST', { name: field(form, 'name'), ...(demo ? {} : { install: true }) });
        setSelection(result.id);
        if (demo) close();
        else setDialog({ name: result.name, system, command: installCommand(system, location.origin, result.code, options) });
        refresh();
      }}>
        {!demo && <fieldset className="agent-os">
          <legend>Operating system</legend>
          <div>{(Object.keys(systems) as System[]).map(key =>
            <button type="button" key={key} aria-pressed={system === key} onClick={() => setSystem(key)}>
              <strong>{systems[key].label}</strong><small>{systems[key].shell}</small>
            </button>)}</div>
          <p className="hint">{systems[system].hint}</p>
        </fieldset>}
        <label>Server name<Input name="name" required maxLength={64} placeholder="production-01" /></label>
        {!demo && <details><summary>Optional monitoring</summary>
          {system !== 'windows' && <label className="checkbox"><Input name="docker" type="checkbox" />Monitor Docker containers</label>}
          <label>Private checks<Textarea name="checks" rows={3} spellCheck={false} placeholder="api http://127.0.0.1:8080/health" /></label>
          <p className="hint">Use up to eight checks, one name and private IP or localhost URL per line.</p>
        </details>}
      </ActionForm></MachineSetup>
    </Modal>}
    {typeof dialog === 'object' && <Modal title={'Connect ' + dialog.name} close={close}>
      <p>Run in <strong>{systems[dialog.system].shell}</strong> on the target {systems[dialog.system].label} machine. This private command works once and expires in 15 minutes.</p>
      {dialog.system === 'windows' && <p>Installs <strong>down bad Agent</strong> in Windows Services. It starts at boot and sends host metrics in the background, including after you sign out.</p>}
      <CopyValue label="Install command" value={dialog.command} />
      <p className="hint">Keep this command out of chat and logs. <a href="/docs#servers" target="_blank" rel="noreferrer">Setup and removal guide ↗</a></p>
    </Modal>}
    {dialog === 'alert' && <Modal title="New infrastructure alert" close={close}>
      <AlertForm api={api} demo={demo} monitors={[]} infrastructure close={close} saved={refresh} />
    </Modal>}
    {match && <AgentUpdates server={selected} api={api} demo={demo} close={close} refresh={refresh}/>}
    {remove && valid && <Modal title={'Remove ' + remove.name + '?'} close={close}>
      <ActionForm label="Remove server" close={close} submit={async () => { if (!valid) return; await api('/servers/' + encodeURIComponent(remove.id), 'DELETE'); close(); refresh(); }}>
        <p><strong>{remove.name}</strong> · {remove.workspace} · {remove.id}</p>
        <p>This revokes the agent token and permanently removes its metrics.</p>
      </ActionForm>
    </Modal>}
  </>;
}
