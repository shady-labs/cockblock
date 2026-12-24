import { useCallback, useEffect, useState } from 'react';
import { ActionForm, CopyValue, Heading, Loading, Modal, Pill, Table, field, time } from '../shared/components';
import type { List, Server, ServerSample } from '../shared/contracts';
import { AlertForm } from './Alerts';
import { installOptions } from './installation';
import { useResource } from './resources';
import type { FeatureProps } from './resources';

function ratio(used: number, total: number) {
  return total > 0 ? 100 * used / total : 0;
}

function Chart({ title, points, unit }: { title: string; points: number[]; unit: string }) {
  const max = Math.max(1, ...points, unit === '%' ? 100 : 0);
  const path = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${index * 100 / Math.max(1, points.length - 1)},${32 - 30 * point / max}`).join(' ');
  return <section className="card resource">
    <h3>{title}</h3><strong>{Math.round(points.at(-1) ?? 0)}{unit}</strong>
    <svg width="100%" height="56" viewBox="0 0 100 34" preserveAspectRatio="none" role="img" aria-label={title + ' recent history'}>
      <path d={path} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" />
    </svg>
  </section>;
}

function ServerDetails({ sample, history }: { sample: ServerSample; history: ServerSample[] }) {
  const services = sample.services;
  return <>
    <p className="report-time">Linux {sample.kernel} · {sample.arch} · Last report {time(sample.time)}</p>
    <div className="resources">
      <Chart title="CPU" points={history.map(item => item.cpu)} unit="%" />
      <Chart title="Memory" points={history.map(item => ratio(item.memoryUsed, item.memory))} unit="%" />
      <Chart title="Disk" points={history.map(item => ratio(item.diskUsed, item.disk))} unit="%" />
      <Chart title="Network" points={history.map(item => (item.rx + item.tx) / 1000)} unit=" kB/s" />
    </div>
    {services ? <div className="service-panels">
      <Table title="Docker" columns={['Container', 'State', 'Health']} rows={services.containers.map(item => ({
        id: item.name, cells: [item.name, item.state, item.health],
      }))} />
      <Table title="Private checks" columns={['Check', 'Protocol', 'Result', 'Latency']} rows={services.checks.map(item => ({
        id: item.name, cells: [item.name, item.type.toUpperCase(), <Pill state={item.up ? 'operational' : 'down'} />, item.latency + ' ms'],
      }))} />
    </div> : <p><a className="link-inline" href="/docs#private">Agent setup for Docker and private checks</a></p>}
  </>;
}

type Dialog = 'add' | 'remove' | 'alert' | { name: string; command: string };

export default function Infrastructure({ api, demo, revision, command, consumeCommand }: FeatureProps) {
  const load = useCallback((signal: AbortSignal) => api<List<Server>>('/servers', 'GET', undefined, signal), [api]);
  const { data, error, refresh } = useResource(load, revision);
  const [selection, setSelection] = useState<string>();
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
    <Heading title="Infrastructure" description="Linux servers, Docker containers and private services.">
      <button className="button primary" onClick={() => setDialog('add')}>Add server</button>
    </Heading>
    {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    {!data && !error && <Loading label="Loading infrastructure…" />}
    {data && !selected && <p className="hint">Install the Down Bad agent to track CPU, memory, disk and network traffic.</p>}
    {selected && <div className="fleet">
      <section className="card server-list"><div className="table-header"><h2 className="card-title">Servers</h2></div>
        {servers.map(server => <button className="server-choice" key={server.id} aria-pressed={selected.id === server.id} onClick={() => setSelection(server.id)}>
          <span>{server.name}</span><Pill state={server.state} />
        </button>)}
      </section>
      <section className="server-detail">
        <div className="server-heading"><h2>{selected.name}</h2><Pill state={selected.state} />
          <button className="button secondary compact" onClick={() => setDialog('alert')}>Set up alerts</button></div>
        {sample ? <ServerDetails sample={sample} history={selected.history} /> : <p className="hint">Waiting for the Linux agent’s first report.</p>}
        <button className="button quiet compact" onClick={() => setDialog('remove')}>Remove server</button>
      </section>
    </div>}
    {dialog === 'add' && <Modal title={demo ? 'Add simulated server' : 'Add server'} close={close}>
      <ActionForm label={demo ? 'Add server' : 'Get install command'} close={close} submit={async form => {
        const options = demo ? '' : installOptions(form);
        const result = await api<Server>('/servers', 'POST', { name: field(form, 'name'), ...(demo ? {} : { install: true }) });
        setSelection(result.id);
        if (demo) close();
        else setDialog({ name: result.name, command: `curl -qfsS '${location.origin}/install.sh' | OVERLINE_URL='${location.origin}' OVERLINE_CODE='${result.code}'${options} sh` });
        refresh();
      }}>
        <label>Server name<input name="name" required maxLength={64} placeholder="production-01" /></label>
        {!demo && <>
          <label className="checkbox"><input name="docker" type="checkbox" />Monitor Docker containers</label>
          <label>Private checks<textarea name="checks" rows={3} spellCheck={false} placeholder="api http://127.0.0.1:8080/health" /></label>
          <p className="hint">Use up to eight checks, one name and private IP or localhost URL per line.</p>
        </>}
      </ActionForm>
    </Modal>}
    {typeof dialog === 'object' && <Modal title={'Connect ' + dialog.name} close={close}>
      <p>Paste this command into your Linux terminal. Keep it private. It works once and expires in 15 minutes.</p>
      <CopyValue label="Install command" value={dialog.command} />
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
