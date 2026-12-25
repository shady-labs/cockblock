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

type Dialog = 'add' | 'remove' | 'alert' | { name: string; command: string; system: System };

export default function Infrastructure({ api, demo, revision, command, consumeCommand }: FeatureProps) {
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
  const close = () => setDialog(undefined);
  const servers = data?.items ?? [];
  const selected = servers.find(server => server.id === selection) ?? servers[0];
  const sample = selected?.history.at(-1);
  return <>
    <Heading title="Infrastructure" description="Linux, Windows and macOS hosts, Docker containers and private checks.">
      <button className="button primary" onClick={() => setDialog('add')}>Add server</button>
    </Heading>
    {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    {!data && !error && <Loading inline label="Loading infrastructure…" />}
    {data && !selected && <p className="hint">Install the down bad agent to track CPU, memory, disk and network traffic.</p>}
    {selected && <section className="server-console" aria-label="Server telemetry">
      <div className="server-tabs" role="tablist" aria-label="Servers" onKeyDown={event => {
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
          <div><h2>{selected.name}</h2>{sample && <p className="hint">Last agent report {time(sample.time)}</p>}</div>
          <div className="actions"><DiagnosticCopy report={serverReport(selected)}/>
            <button className="button secondary compact" onClick={() => setDialog('alert')}>Set up alerts</button>
            <button className="button quiet compact" onClick={() => setDialog('remove')}>Remove server</button></div>
        </header>
        {sample ? <ServerMetrics api={demo?undefined:api} server={selected.id} sample={sample} history={selected.history}
          live={!error && selected.state !== 'offline'} /> : <p className="hint">Waiting for the agent’s first report.</p>}
      </div>
    </section>}
    {dialog === 'add' && <Modal title={demo ? 'Add simulated server' : 'Add server'} close={close}>
      <ActionForm label={demo ? 'Add server' : 'Get install command'} close={close} submit={async form => {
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
        {!demo && <>
          {system !== 'windows' && <label className="checkbox"><Input name="docker" type="checkbox" />Monitor Docker containers</label>}
          <label>Private checks<Textarea name="checks" rows={3} spellCheck={false} placeholder="api http://127.0.0.1:8080/health" /></label>
          <p className="hint">Use up to eight checks, one name and private IP or localhost URL per line.</p>
        </>}
      </ActionForm>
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
    {dialog === 'remove' && selected && <Modal title={'Remove ' + selected.name + '?'} close={close}>
      <ActionForm label="Remove server" close={close} submit={async () => { await api('/servers/' + selected.id, 'DELETE'); close(); refresh(); }}>
        <p>This revokes the agent token and permanently removes its metrics.</p>
      </ActionForm>
    </Modal>}
  </>;
}
