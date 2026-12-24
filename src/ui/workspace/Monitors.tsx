import { BlockGraph } from '../shared/BlockGraph';
import { Dropdown, Option, Input } from '../shared/controls';
import { useCallback, useEffect, useState } from 'react';
import { ActionForm, CopyValue, Heading, Loading, Modal, Pill, Table, field, time } from '../shared/components';
import type { Check, List, Monitor } from '../shared/contracts';
import type { FeatureProps } from './resources';
import { useResource } from '../shared/useResource';

const visibilityLabels = { private: 'Private', radar: 'Public radar', status: 'Status page', both: 'Status page + public radar' };
function visibilityLabel(item: Monitor) {
  if (item.visibility) return visibilityLabels[item.visibility];
  // Older APIs only report the status-page setting.
  return item.published ? 'Listed on status page' : 'Off status page';
}
const monitorTypes = { http: 'HTTP', tcp: 'TCP', heartbeat: 'Heartbeat' };
type Mode = { kind: 'edit' | 'details' | 'delete'; item: Monitor } | { kind: 'new' } | { kind: 'heartbeat'; url: string };

function CheckStrip({ checks }: { checks: Check[] }) {
  const recent = checks.slice(0, 20).reverse();
  if (!recent.length) return <small>No checks yet</small>;
  const label = 'Recent checks, oldest to newest: ' + recent.map(check => check.state).join(', ');
  return <BlockGraph className="console-checks" label={label} columns={recent.map(check => ({
    title: [time(check.time), check.state, check.detail].filter(Boolean).join(' · '),
    level: check.state === 'operational' ? 10 : check.state === 'degraded' ? 5 : check.state === 'down' ? 1 : 0,
    tone: check.state === 'down' || check.state === 'degraded' ? check.state
      : check.state === 'operational' ? 'healthy' : 'neutral',
  }))} />;
}

function CheckHistory({ api, item, revision }: Pick<FeatureProps, 'api' | 'revision'> & { item: Monitor }) {
  const load = useCallback((signal: AbortSignal) => api<List<Check>>('/monitors/' + item.id + '/checks?limit=20', 'GET', undefined, signal), [api, item.id]);
  const { data, error, refresh } = useResource(load, revision);
  if (error) return <p role="alert">{error} <button onClick={refresh}>Retry</button></p>;
  if (!data) return <Loading label="Loading checks…" />;
  return <Table title="Recent checks" columns={['Time', 'Status', 'Result']} rows={data.items.map((check, index) => ({
    id: check.time + ':' + index, cells: [time(check.time), <Pill state={check.state} />, check.detail],
  }))} />;
}

function MonitorForm({ item, pilot, demo, close, save }: {
  item?: Monitor; pilot: boolean; demo: boolean; close(): void; save(data: object): Promise<void>;
}) {
  const [type, setType] = useState<Monitor['type']>(item?.type ?? 'http');
  const min = pilot ? 120 : 30;
  return <ActionForm close={close} label={item ? 'Save monitor' : 'Create monitor'} submit={data => save({
    name: field(data, 'name'), type,
    intervalSeconds: Number(field(data, 'intervalSeconds')), failureThreshold: Number(field(data, 'failureThreshold')),
    published: data.has('published'), paused: data.has('paused'),
    ...(type === 'heartbeat' ? {} : { target: field(data, 'target') }),
  })}>
    <label>Name<Input name="name" required maxLength={80} defaultValue={item?.name} placeholder="Production API" /></label>
    {!item && <label>Monitor type<Dropdown value={type} onValueChange={value => setType(value as Monitor['type'])}>
      {Object.entries(monitorTypes).map(([key, label]) => <Option key={key} value={key}>{label}</Option>)}
    </Dropdown></label>}
    {type !== 'heartbeat' && <label>Endpoint<Input name="target" required maxLength={400} defaultValue={item?.target ?? ''}
      placeholder={type === 'tcp' ? 'example.com:443' : 'https://example.com/health'} /></label>}
    {demo && <p className="hint">Demo checks use sample data.</p>}
    <div className="two-fields">
      <label>Interval in seconds<Input name="intervalSeconds" type="number" min={min} max={86400} required defaultValue={item?.intervalSeconds ?? Math.max(60, min)} /></label>
      <label>Failures before alert<Input name="failureThreshold" type="number" min={1} max={10} required defaultValue={item?.failureThreshold ?? 2} /></label>
    </div>
    <label className="checkbox"><Input name="published" type="checkbox" defaultChecked={item?.published} />Show on the public status page</label>
    {(item?.visibility === 'both' || item?.visibility === 'radar') && <p className="hint">This check also appears on public radar. Unchecking the status page alone keeps it on radar. Pause it to stop radar sharing.</p>}
    {item && <label className="checkbox"><Input name="paused" type="checkbox" defaultChecked={item.paused} />Pause checks</label>}
  </ActionForm>;
}

export default function Monitors({ api, demo, pilot, revision, command, consumeCommand }: FeatureProps) {
  const load = useCallback((signal: AbortSignal) => api<List<Monitor>>('/monitors?recentChecks=20', 'GET', undefined, signal), [api]);
  const { data, error, refresh } = useResource(load, revision, demo ? 5000 : 20000, true);
  const [mode, setMode] = useState<Mode>();
  useEffect(() => {
    if (command === 'new-monitor') {
      setMode({ kind: 'new' });
      consumeCommand?.();
    }
  }, [command, consumeCommand]);
  const close = () => setMode(undefined);
  const monitors = data?.items ?? [];
  return <>
    <Heading title="Monitors" description="Check results for endpoints and scheduled jobs.">
      <button className="button primary" onClick={() => setMode({ kind: 'new' })}>New monitor</button>
    </Heading>
    {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    {!data && !error && <Loading label="Loading monitors…" />}
    {data && <Table title="Check activity" columns={['Monitor', 'Recent checks', 'Status', 'Schedule', 'Actions']} rows={monitors.map(item => ({
      id: item.id, cells: [
        <><strong>{item.name}</strong><small>{item.target ?? 'Scheduled job'}</small><small>{monitorTypes[item.type]} · {demo ? (item.published ? 'In demo preview' : 'Off demo preview') : visibilityLabel(item)}</small></>,
        <CheckStrip checks={item.recentChecks ?? []} />, <Pill state={item.status} />,
        <>Every {item.intervalSeconds}s <small>{time(item.checkedAt)}</small></>,
        <div className="actions"><button className="button quiet compact" onClick={() => setMode({ kind: 'details', item })}>Details</button>
          <button className="button secondary compact" onClick={() => setMode({ kind: 'edit', item })}>Edit</button></div>,
      ],
    }))} />}
    {mode?.kind === 'details' && <Modal title={mode.item.name} close={close}>
      <CheckHistory api={api} item={mode.item} revision={revision} />
      <div className="actions end"><button className="button danger" onClick={() => setMode({ kind: 'delete', item: mode.item })}>Delete monitor</button>
        <button className="button secondary" onClick={() => setMode({ kind: 'edit', item: mode.item })}>Edit monitor</button></div>
    </Modal>}
    {mode?.kind === 'delete' && <Modal title="Delete monitor?" close={close}>
      <ActionForm label="Delete monitor" close={close} submit={async () => { await api('/monitors/' + mode.item.id, 'DELETE'); close(); refresh(); }}>
        <p>This removes {mode.item.name} from your workspace.</p>
      </ActionForm>
    </Modal>}
    {(mode?.kind === 'new' || mode?.kind === 'edit') && <Modal title={mode.kind === 'new' ? 'New monitor' : 'Edit monitor'} close={close}>
      <MonitorForm item={mode.kind === 'edit' ? mode.item : undefined} pilot={pilot} demo={demo} close={close} save={async payload => {
        const saved = await api<Monitor>(mode.kind === 'edit' ? '/monitors/' + mode.item.id : '/monitors', mode.kind === 'edit' ? 'PATCH' : 'POST', payload);
        if (saved.heartbeatPath) setMode({ kind: 'heartbeat', url: new URL(saved.heartbeatPath, location.origin).href });
        else close();
        refresh();
      }} />
    </Modal>}
    {mode?.kind === 'heartbeat' && <Modal title="Heartbeat endpoint" close={close}>
      <p>Keep this URL private. Send a POST when your scheduled job completes.</p><CopyValue label="Heartbeat URL" value={mode.url} />
    </Modal>}
  </>;
}
