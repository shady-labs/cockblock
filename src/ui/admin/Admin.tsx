import { Input } from '../shared/controls';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActionForm, Brand, Heading, Loading, Modal, Pill, Table, field, time } from '../shared/components';
import { HttpError, errorMessage, makeRequest } from '../shared/http';
import { ThemeButton } from '../shared/preferences';
import { useResource } from '../workspace/resources';

interface WorkspaceRow {
  slug: string; name: string; handle?: string; monitors: number; monitor_limit: number;
  servers: number; server_limit: number; hooks: number; hook_limit: number;
  incidents: number; agent_signup: boolean; webhook_signup: boolean;
}
interface UserRow { id: string; handle: string; name: string; created: number; sessions: number; owner: boolean; admin: boolean; suspended: boolean }
interface Overview {
  handle: string; now: number; until: number; worker: boolean; canManageAdmins: boolean;
  settings: { heartbeat: number; capacity: number };
  workspaces: WorkspaceRow[];
  users: UserRow[];
  servers: { id: string; workspace: string; name: string; seen?: number; cpu?: number; used: number; memory: number; disk_used: number; disk: number }[];
  monitors: { id: string; workspace: string; name: string; kind: string; paused: boolean; state: string; failures: number; checked?: number }[];
  deliveries: { id: string; workspace: string; event: string; state: string; attempts: number; created: number }[];
  audit: { id: string; created: number; handle?: string; action: string; target: string; detail: string }[];
}
const tabs = { overview: 'Overview', workspaces: 'Workspaces', users: 'Users', fleet: 'Infrastructure', monitoring: 'Monitoring', audit: 'Audit log' };
type Tab = keyof typeof tabs;
type Action = 'policy' | 'capacity' | 'suspend' | 'restore' | 'revoke' | 'grant-admin' | 'revoke-admin';
const labels: Record<Action, string> = {
  policy: 'Save settings', capacity: 'Save limit', suspend: 'Suspend account', restore: 'Restore account',
  revoke: 'Revoke sessions', 'grant-admin': 'Grant God Mode', 'revoke-admin': 'Revoke God Mode',
};

function activeTab(): Tab {
  const slug = location.hash.slice(1);
  return Object.hasOwn(tabs, slug) ? slug as Tab : 'overview';
}
function percent(used: number, total: number) { return total ? Math.floor(100 * used / total) + '%' : '—'; }

export default function Admin() {
  const request = useMemo(() => makeRequest(), []);
  const [tab, setTab] = useState(activeTab);
  const [query, setQuery] = useState('');
  const [action, setAction] = useState<{ kind: Action; target: string }>();
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const load = useCallback(async (signal: AbortSignal) => {
    try { return await request<Overview>('/admin/overview', 'GET', undefined, signal); }
    catch (error) {
      if (error instanceof HttpError && error.status === 401) location.replace('/app?admin-login');
      if (error instanceof HttpError && error.status === 403) location.replace('/app');
      throw error;
    }
  }, [request]);
  const { data, error, refresh } = useResource(load, 0);
  useEffect(() => {
    function hash() { setTab(activeTab()); setQuery(''); }
    function restore(event: PageTransitionEvent) { if (event.persisted) location.reload(); }
    window.addEventListener('hashchange', hash);
    window.addEventListener('pageshow', restore);
    const interval = setInterval(() => { if (!document.hidden && !document.querySelector('dialog[open]')) refresh(); }, 30000);
    return () => {
      window.removeEventListener('hashchange', hash);
      window.removeEventListener('pageshow', restore);
      clearInterval(interval);
    };
  }, [refresh]);
  useEffect(() => {
    if (!data) return;
    const expiry = setTimeout(() => location.replace('/app?admin-login'), Math.max(0, data.until - data.now));
    return () => clearTimeout(expiry);
  }, [data]);

  async function enter(target: string) {
    setBusy(true); setFailure('');
    try {
      const visit = await request<{ id: string }>('/admin/manage', 'POST', { action: 'enter', target });
      location.assign('/admin/workspace/' + encodeURIComponent(visit.id));
    } catch (error) { setFailure(errorMessage(error)); setBusy(false); }
  }
  const visit = (target: string) => <button className="button secondary compact" disabled={busy} onClick={() => void enter(target)}>Enter workspace</button>;
  const control = (kind: Action, target: string, label = labels[kind]) =>
    <button className="button quiet compact" onClick={() => setAction({ kind, target })}>{label}</button>;
  const selected = data?.workspaces.find(item => item.slug === action?.target);
  const subject = data?.users.find(item => item.id === action?.target);
  const workspaceName = (slug: string) => data?.workspaces.find(item => item.slug === slug)?.name ?? slug;
  const match = (item: object, workspace?: string) => [...Object.values(item), workspace ? workspaceName(workspace) : ''].join(' ')
    .toLowerCase().includes(query.trim().toLowerCase());
  const close = () => setAction(undefined);

  return <>
    <header><Brand href="/app" /><strong>God Mode</strong><span id="actor" className="metric">{data && '@' + data.handle}</span>
      <ThemeButton /><a className="button secondary compact" href="/app">Exit admin</a></header>
    <main>
      <nav id="tabs" aria-label="Administration">{(Object.keys(tabs) as Tab[]).map(key =>
        <a key={key} href={'#' + key} aria-current={key === tab ? 'page' : undefined}>{tabs[key]}</a>)}</nav>
      <Heading title={tabs[tab]} description={data ? 'Updated ' + time(data.now) + ' · Access until ' + time(data.until) : 'Verifying access…'}>
        <button className="button secondary" onClick={refresh}>Refresh</button>
      </Heading>
      {(error || failure) && <p role="alert">{failure || error}</p>}
      {!data && !error && <Loading />}
      {tab !== 'overview' && <label>Filter results<Input id="search" type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>}
      {data && <section id="results">
        {tab === 'overview' && <>
          <div className="god-stats">{[['Users', data.users.length], ['Workspaces', data.workspaces.length], ['Monitors', data.monitors.length],
            ['Servers', data.servers.length], ['Open incidents', data.workspaces.reduce((total, row) => total + row.incidents, 0)]].map(([label, value]) =>
            <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
          <section className="card god-health"><Pill state="operational">API online</Pill><Pill state="operational">Database online</Pill>
            <Pill state={data.worker ? 'operational' : 'down'}>{data.worker ? 'Worker online' : 'Worker overdue'}</Pill>
            <span className="metric">Worker heartbeat · {time(data.settings.heartbeat)}</span>
            {control('capacity', '', 'Account cap · ' + data.settings.capacity)}</section>
        </>}
        {(tab === 'overview' || tab === 'workspaces') && <Table title="Workspaces" columns={['Workspace', 'Owner', 'Monitors', 'Servers', 'Hooks', 'Open incidents', 'Manage']}
          rows={data.workspaces.filter(row => match(row)).map(row => ({ id: row.slug, cells: [
            <><strong>{row.name}</strong><small>{row.slug}</small></>, row.handle ? '@' + row.handle : 'Unlinked',
            row.monitors + ' / ' + row.monitor_limit, row.servers + ' / ' + row.server_limit, row.hooks + ' / ' + row.hook_limit,
            row.incidents, <div className="actions">{control('policy', row.slug, 'Settings')}{visit(row.slug)}</div>,
          ] }))} />}
        {tab === 'users' && <Table title="Accounts" columns={['User', 'Created', 'Sessions', 'Access', 'Manage']}
          rows={data.users.filter(row => match(row)).map(row => ({ id: row.id, cells: [
            <><strong>@{row.handle}</strong><small>{row.name}</small></>, time(row.created), row.sessions,
            <Pill state={row.suspended ? 'down' : 'operational'}>{row.owner ? 'Owner' : row.admin ? 'Admin' : row.suspended ? 'Suspended' : 'Active'}</Pill>,
            row.owner ? 'Protected' : row.admin ? (data.canManageAdmins ? control('revoke-admin', row.id) : 'Protected') :
              <div className="actions">{data.canManageAdmins && !row.suspended && control('grant-admin', row.id)}
                {control('revoke', row.id)}{control(row.suspended ? 'restore' : 'suspend', row.id)}</div>,
          ] }))} />}
        {tab === 'fleet' && <Table title="Linux servers" columns={['Server', 'Workspace', 'Agent', 'CPU', 'Memory', 'Disk', 'Last report', 'Manage']}
          rows={data.servers.filter(row => match(row, row.workspace)).map((row, index) => ({ id: row.id ?? String(index), cells: [
            row.name, workspaceName(row.workspace), <Pill state={!row.seen ? 'pending' : data.now - Number(row.seen) > 90000 ? 'offline' : 'online'} />,
            row.cpu == null ? '—' : row.cpu + '%', percent(row.used, row.memory), percent(row.disk_used, row.disk), time(row.seen), visit(row.workspace),
          ] }))} />}
        {tab === 'monitoring' && <>
          <Table title="Monitor health" columns={['Monitor', 'Workspace', 'Status', 'Failures', 'Last check', 'Manage']}
            rows={data.monitors.filter(row => match(row, row.workspace)).map((row, index) => ({ id: row.id ?? String(index), cells: [
              <><strong>{row.name}</strong><small>{row.kind}</small></>, workspaceName(row.workspace), <Pill state={row.paused ? 'paused' : row.state} />,
              row.failures, time(row.checked), visit(row.workspace),
            ] }))} />
          <Table title="Latest deliveries" columns={['Workspace', 'Event', 'State', 'Attempts', 'Created']}
            rows={data.deliveries.filter(row => match(row, row.workspace)).map((row, index) => ({ id: row.id ?? String(index), cells: [
              workspaceName(row.workspace), row.event, <Pill state={row.state} />, row.attempts, time(row.created),
            ] }))} />
        </>}
        {(tab === 'overview' || tab === 'audit') && <Table title="Admin activity" columns={['When', 'Actor', 'Action', 'Target', 'Details']}
          rows={data.audit.filter(row => match(row)).slice(0, tab === 'overview' ? 5 : 100).map((row, index) => ({
            id: row.id ?? String(index), cells: [time(row.created), row.handle ?? 'Former admin', row.action, row.target, row.detail],
          }))} />}
      </section>}
    </main>
    {action && data && <Modal title={(action.kind === 'policy' ? selected?.name + ' settings' : labels[action.kind]) + (subject ? ' · @' + subject.handle : '')} close={close}>
      <ActionForm label={labels[action.kind]} close={close} submit={async form => {
        const payload = action.kind === 'policy' ? {
          monitors: Number(field(form, 'monitors')), servers: Number(field(form, 'servers')), hooks: Number(field(form, 'hooks')),
          agentSignup: form.has('agentSignup'), webhookSignup: form.has('webhookSignup'),
        } : action.kind === 'capacity' ? { value: Number(field(form, 'value')) } : {};
        await request('/admin/manage', 'POST', { action: action.kind, target: action.target, ...payload });
        close(); refresh();
      }}>
        {action.kind === 'policy' && selected && <>
          <label>Monitors<Input type="number" name="monitors" min={0} max={100} required defaultValue={selected.monitor_limit} /></label>
          <label>Servers<Input type="number" name="servers" min={0} max={100} required defaultValue={selected.server_limit} /></label>
          <label>Webhooks<Input type="number" name="hooks" min={0} max={25} required defaultValue={selected.hook_limit} /></label>
          <label className="checkbox"><Input type="checkbox" name="agentSignup" defaultChecked={selected.agent_signup} />Allow new agents</label>
          <label className="checkbox"><Input type="checkbox" name="webhookSignup" defaultChecked={selected.webhook_signup} />Allow new webhooks</label>
        </>}
        {action.kind === 'capacity' && <label>Maximum accounts<Input type="number" name="value" min={0} max={10000} required defaultValue={data.settings.capacity} /></label>}
        {subject && <p>This account change will appear in the audit log.</p>}
      </ActionForm>
    </Modal>}
  </>;
}
