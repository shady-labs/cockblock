import {AccessState, announceChange, useAccess, useAccessChanges} from '../shared/access';
import { Dropdown, Option, Input } from '../shared/controls';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionForm, Brand, Loading, Modal, field } from '../shared/components';
import type { Account, Session } from '../shared/contracts';
import { HttpError, errorMessage, makeRequest } from '../shared/http';
import type { Request } from '../shared/http';
import { ThemeButton, usePreferences } from '../shared/preferences';
import type { createDemo } from './demo-model';
import Auth from './Auth';
import {ActivityFeed, ApprovalLink} from './ActivityFeed';
import type { FeatureCommand } from './resources';

const Connect = lazy(() => import('./Connect'));

const sections = {
  monitors: { label: 'Monitors', icon: 'M1 8h3V5h3V2h2v9h3V7h3', Page: lazy(() => import('./Monitors')) },
  infrastructure: { label: 'Infrastructure', icon: 'M2 2h12v5H2zM2 9h12v5H2zM4 4.5h2M4 11.5h2', Page: lazy(() => import('./Infrastructure')) },
  alerts: { label: 'Alerts', icon: 'M8 1v2M5 3h6v2h1v5h2v2H2v-2h2V5h1zM7 14h2', Page: lazy(() => import('./Alerts')) },
  status: { label: 'Status Pages', icon: 'M2 2h12v12H2zM3 6h10M5 9h6M5 11h4', Page: lazy(() => import('./StatusPages')) },
  developers: { label: 'AI & Integrations', icon: 'M5 4L1 8l4 4M11 4l4 4-4 4M10 1L6 15', Page: lazy(() => import('./Developers')) },
};
type Section = keyof typeof sections;
const shortcuts: { section: Section; action: FeatureCommand; label: string }[] = [
  { section: 'monitors', action: 'new-monitor', label: 'New monitor' },
  { section: 'infrastructure', action: 'add-server', label: 'Add server' },
  { section: 'alerts', action: 'new-alert', label: 'New alert' },
  { section: 'status', action: 'new-component', label: 'Add component' },
  { section: 'status', action: 'post-incident', label: 'Post incident' },
  { section: 'status', action: 'page-settings', label: 'Page settings' },
];
type Demo = ReturnType<typeof createDemo>;

function currentSection(): Section {
  const hash = location.hash.slice(1).split('?')[0];
  return Object.hasOwn(sections, hash) ? hash as Section : 'monitors';
}

function WorkspaceLayout({ account, request, demo, visit }: {
  account: Account; request: Request; demo?: Demo; visit?: string;
}) {
  const [section, setSection] = useState(currentSection);
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState<'link' | 'quick' | 'tools' | 'switch'>();
  const [search, setSearch] = useState('');
  const [command, setCommand] = useState<{ section: Section; action: FeatureCommand }>();
  const consumeCommand = useCallback(() => setCommand(undefined), []);
  const {request: guarded, retire, deny, message} = useAccess(demo, visit ? undefined : account.workspace.slug);
  const [notice, setNotice] = useState('');

  const compact = usePreferences(state => state.compact);
  const toggleCompact = usePreferences(state => state.toggleCompact);
  const { Page } = sections[section];
  const available = (Object.keys(sections) as Section[]).filter(key => !visit || key !== 'developers');
  const main = useRef<HTMLElement>(null);
  const api: Request = useMemo(() => (path, method, payload, signal) =>
    guarded((visit ? visit + '/api' : '/app/api') + path, method, payload, signal), [guarded, visit]);
  const refresh = () => setRevision(value => value + 1);
  const exitVisit = useCallback(async () => {
    if (!retire()) return;
    try {
      await request('/admin/manage', 'POST', { action: 'exit', target: visit?.split('/').at(-1) });
      announceChange('session');
      location.replace('/admin');
    } catch { deny(); }
  }, [request, visit, retire, deny]);
  useEffect(() => {
    function handleHash() { setSection(currentSection()); window.scrollTo(0, 0); }
    function handleKey(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k' || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      setSearch('');
      setDialog('quick');
    }
    window.addEventListener('hashchange', handleHash);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('hashchange', handleHash);
      window.removeEventListener('keydown', handleKey);
    };
  }, []);
  useEffect(() => {
    if (!visit || !account.expires) return;
    const timer = setTimeout(() => void exitVisit(), Math.max(0, account.expires - Date.now()));
    return () => clearTimeout(timer);
  }, [account.expires, exitVisit, visit]);

  async function accountAction(path: string, body?: object) {
    if (!retire()) return;
    try {
      await request('/app/auth' + path, 'POST', body);
      announceChange('session');
      if (path === '/sign-out') location.replace('/app?login');
      else location.reload();
    } catch { deny(); }
  }

  if (message !== undefined) return <AccessState message={message} admin={Boolean(visit)}/>;
  const tools = <>
        {account.admin && !visit && <a className="button quiet compact" href="/admin">God Mode</a>}
        {!demo && !visit && <button className="button quiet compact" onClick={() => setDialog('link')}>Link workspace</button>}
        <ThemeButton />
        {demo ? <a className="button quiet compact" href="/">Exit demo</a> : <button className="button quiet compact" onClick={() => void accountAction('/sign-out')}>Sign out</button>}
        <a href="/docs">Documentation</a>
  </>;
  const toggleLabel = compact ? 'Expand sidebar' : 'Collapse sidebar';
  const dashboard = <div className={compact ? 'dashboard compact-rail react-dashboard' : 'dashboard react-dashboard'} id="dashboard">
    <a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); main.current?.focus(); }}>Skip to main content</a>
    <aside className="rail" aria-label="Workspace navigation">
      <div className="rail-header">
        <Brand href={demo ? '/demo' : '/app'} />
        <button className="rail-toggle" type="button" aria-label={toggleLabel} title={toggleLabel}
          aria-expanded={!compact} onClick={toggleCompact}>
          <svg className="console-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M1 2h14v12H1zM6 2v12"/><path d={compact ? 'm9 5 3 3-3 3' : 'm12 5-3 3 3 3'}/>
          </svg>
        </button>
      </div>
      <button className="rail-shortcut" type="button" aria-label={'Workspace: '+account.workspace.name}
        title={account.workspace.name} onClick={()=>setDialog('switch')} aria-haspopup="dialog">
        {Array.from(account.workspace.name.trim())[0]?.toUpperCase()}
      </button>
      <div className="workspace-control">
        <label><span className="visually-hidden">Workspace</span>
          <Dropdown aria-label="Workspace" value={account.workspace.slug} disabled={Boolean(demo || visit)}
            onValueChange={slug => void accountAction('/workspace/select', { slug })}>
            {account.workspaces.map(item => <Option key={item.slug} value={item.slug}>{item.name}</Option>)}
          </Dropdown></label>
      </div>
      <nav className="react-nav" aria-label="Workspace">
        {available.map(key => <a key={key} href={'#' + key} title={sections[key].label} aria-label={sections[key].label}
          aria-current={section === key ? 'page' : undefined}>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="console-icon"><path d={sections[key].icon} /></svg>
          <span>{sections[key].label}</span>
        </a>)}
        {!visit && !demo && <ApprovalLink/>}
      </nav>
      <div className="react-rail-actions">
        <button className="button secondary compact" onClick={() => { setSearch(''); setDialog('quick'); }} title="Quick actions" aria-label="Quick actions">
          <svg className="console-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M9 1 3 9h4l-1 6 7-9H9z"/></svg>
          <span>Quick actions</span>
        </button>
        <button className="rail-shortcut" type="button" title="Workspace tools" aria-label="Workspace tools"
          aria-haspopup="dialog" onClick={()=>setDialog('tools')}>
          <svg className="console-icon" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M1 4h3m3 0h8M1 12h8m3 0h3"/><circle cx="5.5" cy="4" r="1.8"/><circle cx="10.5" cy="12" r="1.8"/>
          </svg>
        </button>
        <details className="rail-menu"><summary>Workspace tools</summary><div className="rail-menu-body">
          {tools}
        </div></details>
      </div>
    </aside>
    <main ref={main} id="main-content" tabIndex={-1}>
      {visit && <section className="admin-visit"><strong>God Mode · {account.workspace.name}</strong>
        <span>Changes are live and logged</span><button className="button secondary compact" onClick={() => void exitVisit()}>Exit workspace</button></section>}
      {demo && <section className="demo-tools" aria-label="Demo controls">
        <div><strong>Interactive demo</strong><small>Simulated data · Changes reset on reload</small></div>
        <button className="button secondary compact" onClick={() => {
          const failed = demo.toggle();
          setNotice(failed ? 'API down. Check Alerts and Status Pages.' : 'API restored. The incident is resolved.');
          refresh();
        }}>{demo.outage ? 'Restore API' : 'Simulate outage'}</button>
        <a className="button quiet compact" href="/demo">Reset</a><a className="button primary compact" href="/app">Get started</a>
      </section>}
      {notice && <p role="status">{notice}</p>}
      {!available.includes(section) ? <p role="alert">Developer access requires a direct workspace session.</p> :
      <Suspense fallback={<Loading inline />}><Page key={account.workspace.slug + ':' + section}
        command={command?.section === section ? command.action : undefined} consumeCommand={consumeCommand}
        workspace={account.workspace.slug} api={api} demo={Boolean(demo)} pilot={Boolean(account.workspace.pilot)} revision={revision} /></Suspense>}
    </main>
    {dialog === 'tools' && <Modal title="Workspace tools" close={()=>setDialog(undefined)}>
      <div className="rail-menu-body">{tools}</div>
    </Modal>}
    {dialog === 'switch' && <Modal title="Workspace" close={()=>setDialog(undefined)}>
      <div className="rail-menu-body">
        {account.workspaces.map(item=><button key={item.slug} className="button secondary"
          aria-current={item.slug===account.workspace.slug ? 'true' : undefined}
          disabled={Boolean(demo || visit || item.slug===account.workspace.slug)}
          onClick={()=>void accountAction('/workspace/select',{slug:item.slug})}>
          {item.name}{item.slug===account.workspace.slug && ' · Current'}
        </button>)}
      </div>
    </Modal>}
    {dialog === 'link' && <Modal title="Link an existing workspace" close={() => setDialog(undefined)}>
      <ActionForm label="Link workspace" close={() => setDialog(undefined)} submit={async data => {
        await accountAction('/workspace/link', { key: field(data, 'key').trim() });
      }}>
        <label>Workspace API key<Input name="key" type="password" autoComplete="off" maxLength={47} required /></label>
      </ActionForm>
    </Modal>}
    {dialog === 'quick' && <Modal title="Quick actions" close={() => setDialog(undefined)}>
      <label>Find a section<Input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>
      <div className="actions">{available
        .filter(key => sections[key].label.toLowerCase().includes(search.trim().toLowerCase()))
        .map(key => <a className="button secondary compact" key={key} href={'#' + key} onClick={() => setDialog(undefined)}>{sections[key].label}</a>)}
        {shortcuts.filter(item => item.label.toLowerCase().includes(search.trim().toLowerCase())).map(item =>
          <a key={item.action} className="button secondary compact" href={'#' + item.section} onClick={() => {
            setDialog(undefined);
            setCommand(item);
          }}>{item.label}</a>)}
      </div>
    </Modal>}
  </div>;
  return visit ? dashboard : <ActivityFeed api={api} demo={Boolean(demo)}>{dashboard}</ActivityFeed>;
}

export default function Workspace({ demo, visit, connect }: { demo?: Demo; visit?: string; connect?: boolean }) {
  const query = new URLSearchParams(location.search);
  const admin = !connect && query.has('admin-login');
  const request = useMemo(() => makeRequest(demo), [demo]);
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ session?: Session; error?: string; login?: boolean }>({});
  const reload = useCallback(() => { setState({}); setVersion(value => value + 1); }, []);
  useAccessChanges('session', !demo && !admin && !state.session?.user, reload);
  useEffect(() => {
    if (admin) return;
    const controller = new AbortController();
    void request<Session>(visit ? visit + '/context' : '/app/auth/session', 'GET', undefined, controller.signal).then(
      session => { if (!controller.signal.aborted) setState({ session, login: version > 0 }); },
      error => {
        if (controller.signal.aborted) return;
        if (visit && error instanceof HttpError && [401, 403].includes(error.status)) { location.replace('/admin'); return; }
        setState({ session: { user: null }, error: errorMessage(error) });
      },
    );
    return () => controller.abort();
  }, [request, admin, visit, version]);
  if (admin) return <Auth request={request} complete={reload} initialLogin admin />;
  if (!state.session) return <Loading />;
  if (!state.session.user && visit) return <AccessState message="This visit is no longer available. Check your administrator access." admin/>;
  if (!state.session.user) return <Auth request={request} complete={reload} connect={connect} initialLogin={connect || query.has('login') || location.hash.startsWith('#developers?request=') || Boolean(state.login)} admin={false} error={state.error} />;
  if (connect) return <Connect account={state.session} request={request} />;
  return <WorkspaceLayout key={state.session.workspace.slug} account={state.session} request={request} demo={demo} visit={visit} />;
}
