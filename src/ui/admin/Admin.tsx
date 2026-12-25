import type { AdminOverview } from '../shared/contracts';
import { Input } from '../shared/controls';
import { useCallback, useEffect, useState } from 'react';
import { ActionForm, Brand, Heading, Loading, Modal, Pill, Table, field, time } from '../shared/components';
import { errorMessage } from '../shared/http';
import { AccessState, useAccess } from '../shared/access';
import { ThemeButton } from '../shared/preferences';
import { useResource } from '../shared/useResource';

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
  const access = useAccess();
  if (access.message !== undefined) return <AccessState message={access.message} admin/>;
  return <AdminView {...access}/>;
}

function AdminView({request, retire}: ReturnType<typeof useAccess>) {
  const [tab, setTab] = useState(activeTab);
  const [query, setQuery] = useState('');
  const [action, setAction] = useState<{ kind: Action; target: string }>();
  const [visitTarget, setVisit] = useState<string>();
  const [attention, filter] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const load = useCallback((signal: AbortSignal) =>
    request<AdminOverview>('/admin/overview', 'GET', undefined, signal), [request]);
  const { data, error, refresh } = useResource(load, 0, 30000, true);
  useEffect(() => {
    function hash() { setTab(activeTab()); setQuery(''); }
    window.addEventListener('hashchange', hash);
    return () => {
      window.removeEventListener('hashchange', hash);
    };
  }, []);
  useEffect(() => {
    if (!data) return;
    const expiry = setTimeout(() => { if (retire()) location.replace('/app?admin-login'); }, Math.max(0, data.until - data.now));
    return () => clearTimeout(expiry);
  }, [data, retire]);

  async function enter(target: string) {
    setBusy(true); setFailure('');
    try {
      const visit = await request<{ id: string }>('/admin/manage', 'POST', { action: 'enter', target });
      if (retire()) location.assign('/admin/workspace/' + encodeURIComponent(visit.id));
    } catch (error) { setFailure(errorMessage(error)); setBusy(false); }
  }
  const visit = (target: string) => <button className="button secondary compact" disabled={busy} onClick={() => setVisit(target)}>Enter workspace</button>;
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
      <ThemeButton /><a className="button secondary compact" href="/app" onClick={() => retire()}>Exit admin</a></header>
    <main>
      <nav id="tabs" aria-label="Administration">{(Object.keys(tabs) as Tab[]).map(key =>
        <a key={key} href={'#' + key} aria-current={key === tab ? 'page' : undefined}>{tabs[key]}</a>)}</nav>
      <Heading title={tabs[tab]} description={data ? 'Updated ' + time(data.now) + ' · Access until ' + time(data.until) : 'Verifying access…'}>
        <button className="button secondary" onClick={refresh}>Refresh</button>
      </Heading>
      {(error || failure) && <p role="alert">{failure || error}</p>}
      {!data && !error && <Loading inline label="Loading admin dashboard…" />}
      {tab !== 'overview' && <label>Filter results<Input id="search" type="search" value={query} onChange={event => setQuery(event.target.value)} /></label>}
      {data && <section id="results">
        {tab === 'overview' && <>
          <section className="card card-body">
            <h2>Needs attention</h2>
            <div className="actions">
              <a href="#fleet">{data.servers.filter(s=>!s.seen||data.now-s.seen>90000).length} missing reports</a>
              <a href="#monitoring">{data.settings.overdue??'—'} late checks</a>
              <a href="#monitoring">{(data.deliveries??[]).filter(row=>row.state==='failed').length} recent delivery failures</a>
            </div>
            <p>Last completed cycle · {time(data.settings.completed)} · Oldest due notification · {data.settings.oldest_due?time(data.settings.oldest_due):'None'}</p>
            {!!data.settings.last_failure && <p role="status">Recent processing failure · {time(data.settings.last_failure)}</p>}
          </section>
          <div className="god-stats">{[['Users', data.users.length], ['Workspaces', data.workspaces.length], ['Monitors', data.monitors.length],
            ['Servers', data.servers.length], ['Open incidents', data.workspaces.reduce((total, row) => total + row.incidents, 0)]].map(([label, value]) =>
            <div key={label}><a href={'#'+({Users:'users',Workspaces:'workspaces',Monitors:'monitoring',Servers:'fleet'}[String(label)]??'workspaces')}>{label}</a><strong>{value}</strong></div>)}</div>
          <section className="card god-health"><Pill state="operational">API online</Pill><Pill state="operational">Database online</Pill>
            <Pill state={data.worker ? 'operational' : 'down'}>{data.worker ? 'Worker online' : 'Worker overdue'}</Pill>
            <span className="metric">Worker heartbeat · {time(data.settings.heartbeat)}</span>
            <details><summary>Capacity settings</summary>{control('capacity', '', 'Account cap · ' + data.settings.capacity)}</details></section>
        </>}
        {tab === 'workspaces' && <Table title="Workspaces" columns={['Workspace', 'Owner', 'Monitors', 'Servers', 'Hooks', 'Open incidents', 'Manage']}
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
              <details><summary>Manage access</summary><div className="actions">{data.canManageAdmins && !row.suspended && control('grant-admin', row.id)}
                {control('revoke', row.id)}{control(row.suspended ? 'restore' : 'suspend', row.id)}</div></details>,
          ] }))} />}
        {tab === 'fleet' && <div className="actions">
          <button className="button compact" aria-pressed={attention} onClick={()=>filter(true)}>Needs attention</button>
          <button className="button compact" aria-pressed={!attention} onClick={()=>filter(false)}>All servers</button>
        </div>}
        {tab === 'fleet' && <Table title="Servers" columns={['Server', 'Workspace', 'Agent', 'CPU', 'Memory', 'Disk', 'Last report', 'Manage']}
          rows={data.servers.filter(row => match(row, row.workspace) && (!attention||!row.seen||data.now-row.seen>90000)).sort((a,b)=>(a.seen||0)-(b.seen||0)).map((row, index) => ({ id: row.id ?? String(index), cells: [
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
        {tab === 'audit' && <Table title="Admin activity" columns={['When', 'Actor', 'Action', 'Target', 'Details']}
          rows={data.audit.filter(row => match(row)).slice(0,100).map((row, index) => ({
            id: row.id ?? String(index), cells: [time(row.created), row.handle ?? 'Former admin', row.action, row.target, <details><summary>Event details</summary>{row.id} · {row.detail}</details>],
          }))} />}
      </section>}
      {visitTarget && <Modal title="Enter workspace?" close={()=>setVisit(undefined)}>
        <p>Visit {workspaceName(visitTarget)} ({visitTarget}) as a platform administrator. This visit is recorded.</p>
        <button className="button primary" disabled={busy} onClick={()=>{setVisit(undefined);void enter(visitTarget);}}>Enter workspace</button>
      </Modal>}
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
        {subject && <p>Current role · {subject.admin?'Admin':'Member'}. {action.kind==='grant-admin'?'This allows entry into every workspace.':action.kind==='revoke-admin'?'This removes platform-wide administration.':''} This change will appear in the audit log.</p>}
      </ActionForm>
    </Modal>}
  </>;
}
