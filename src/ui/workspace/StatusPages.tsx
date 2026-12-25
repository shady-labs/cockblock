import {DiagnosticCopy} from './DiagnosticCopy';
import {incidentReport} from './diagnostics';
import { Dropdown, Option, Input, Textarea } from '../shared/controls';
import { useCallback, useEffect, useState } from 'react';
import { ActionForm, Heading, Loading, Modal, Pill, Table, field, stateNames, time } from '../shared/components';
import type { Incident, List, Page, Service, Services } from '../shared/contracts';
import { useResource } from '../shared/useResource';
import type { FeatureProps } from './resources';

const serviceStates = ['operational', 'degraded', 'down', 'maintenance'];
const incidentStates = ['investigating', 'identified', 'monitoring', 'resolved'];
type Mode = { kind: 'component' | 'remove'; item?: Service } | { kind: 'incident'; item?: Incident } | { kind: 'settings' | 'preview' };

function StateOptions({ values }: { values: string[] }) {
  return <>{values.map(state => <Option key={state} value={state}>{stateNames[state]}</Option>)}</>;
}

export default function StatusPages({ api, revision, demo, command, consumeCommand }: FeatureProps) {
  const load = useCallback(async (signal: AbortSignal) => {
    const [page, services, incidents] = await Promise.all([
      api<Page>('/status-page', 'GET', undefined, signal),
      api<Services>('/status-page/components', 'GET', undefined, signal),
      api<List<Incident>>('/incidents?published=true', 'GET', undefined, signal),
    ]);
    return { page, services, incidents: incidents.items };
  }, [api]);
  const { data, error, refresh } = useResource(load, revision, 20000, true);
  const [mode, setMode] = useState<Mode>();
  useEffect(() => {
    if (!data || !command) return;
    if (command === 'new-component') setMode({ kind: 'component' });
    else if (command === 'post-incident') setMode({ kind: 'incident' });
    else if (command === 'page-settings') setMode({ kind: 'settings' });
    else return;
    consumeCommand?.();
  }, [data, command, consumeCommand]);
  const close = () => setMode(undefined);
  const done = () => { close(); refresh(); };
  if (!data) return error ? <p role="alert">{error} <button onClick={refresh}>Retry</button></p> : <Loading inline label="Loading status page…" />;
  const { page, services, incidents } = data;
  const empty = !services.items.length && !services.monitors.length;
  const audience = demo ? 'Simulated updates only. No public posts.' : page.enabled
    ? 'Public · Anyone with the link can read this update immediately.'
    : 'Draft · Visitors will see this update when you publish the page.';
  return <>
    <Heading title="Status Pages" description={demo?'Simulated · Only you can see this preview.':page.enabled?'Anyone with the link can view updates.':'Only your workspace can see this draft.'}>
      <button className={page.enabled && !empty ? 'button primary':'button secondary'} onClick={() => setMode({ kind: 'incident' })}>Post incident</button>
    </Heading>
    {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    <section className="publishing-strip" aria-label="Public status page">
      <div className="publishing-identity"><h2>{page.title}</h2><span className="metric">{page.path}</span></div>
      <div className="publishing-actions"><Pill state={page.enabled ? 'operational' : 'paused'}>
        {page.enabled ? (demo ? 'Preview' : 'Published') : 'Draft'}</Pill>
        {demo || !page.enabled ? <button className={empty || page.enabled ? 'button quiet compact':'button primary compact'} onClick={() => setMode({ kind: 'preview' })}>Preview status page</button>
          : page.enabled && <a className="button quiet compact" href={page.path}>Open status page</a>}
        <button className="button secondary compact" onClick={() => setMode({ kind: 'settings' })}>Page settings</button>
      </div>
    </section>
    <div className="actions"><button className={empty?'button primary':'button secondary'} onClick={() => setMode({ kind: 'component' })}>Add component</button></div>
    <div className="status-layout">
      <Table title="Components" columns={['Component', 'Status', 'Source', 'Actions']} rows={[
        ...services.items.map(item => ({ id: item.id, cells: [item.name, <Pill state={item.freshness==='stale'&&item.state!=='down'?'stale':item.state} />, 'Manual',
          <div className="actions"><button className="button secondary compact" onClick={() => setMode({ kind: 'component', item })}>Edit</button>
            <button className="button quiet compact" onClick={() => setMode({ kind: 'remove', item })}>Remove</button></div>] })),
        ...services.monitors.map(item => ({ id: item.id, cells: [item.name, <Pill state={item.freshness==='stale'&&item.state!=='down'?'stale':item.state} />, 'Monitor', <a href={'#monitors?monitor='+encodeURIComponent(item.id)}>View monitor</a>] })),
      ]} />
      <section className="card"><div className="table-header"><h2 className="card-title">Incident log</h2></div>
        {incidents.length ? <ul className="incident-feed">{incidents.map(item => <li className="incident-entry" key={item.id}>
          <div className="incident-entry-header"><Pill state={item.state} /><h3>{item.title}</h3></div>
          <div className="incident-entry-meta">{time(item.opened)} <button className="button quiet compact" onClick={() => setMode({ kind: 'incident', item })}>Details</button></div>
        </li>)}</ul> : <p className="card-body hint">No incidents posted yet.</p>}
      </section>
    </div>
    {mode?.kind === 'component' && <Modal title={mode.item ? 'Edit component' : 'Add component'} close={close}>
      <ActionForm label={mode.item ? 'Save component' : 'Add component'} close={close} submit={async form => {
        await api('/status-page/components' + (mode.item ? '/' + mode.item.id : ''), mode.item ? 'PATCH' : 'POST', Object.fromEntries(form));
        done();
      }}>
        <p>Manual component · You control its status.</p>
        <label>Name<Input name="name" required maxLength={80} defaultValue={mode.item?.name} /></label>
        <label>Status<Dropdown name="state" defaultValue={mode.item?.state ?? 'operational'}><StateOptions values={serviceStates} /></Dropdown></label>
      </ActionForm>
    </Modal>}
    {mode?.kind === 'remove' && mode.item && <Modal title="Remove component?" close={close}>
      <ActionForm label="Remove component" close={close} submit={async () => { await api('/status-page/components/' + mode.item?.id, 'DELETE'); done(); }}>
        <p>Remove <strong>{mode.item.name}</strong>? Posted incidents stay in the history.</p>
      </ActionForm>
    </Modal>}
    {mode?.kind === 'settings' && <Modal title="Page settings" close={close}>
      <ActionForm label="Save settings" close={close} submit={async form => {
        await api('/status-page', 'PATCH', { ...Object.fromEntries(form), enabled: form.has('enabled') }); done();
      }}>
        <label>Page title<Input name="title" required maxLength={80} defaultValue={page.title} /></label>
        <label>Description<Textarea name="description" rows={3} maxLength={240} defaultValue={page.description} /></label>
        <label>Public page theme<Dropdown name="theme" defaultValue={page.theme}><Option value="light">Light</Option><Option value="graphite">Graphite</Option></Dropdown></label>
        <label className="checkbox"><Input name="enabled" type="checkbox" defaultChecked={page.enabled} />Publish this status page</label>
      </ActionForm>
    </Modal>}
    {mode?.kind === 'incident' && <Modal title={mode.item?.title ?? 'Post incident'} close={close}>
      {mode.item && <div className="actions"><DiagnosticCopy report={incidentReport(mode.item)}/></div>}
      {mode.item && <ol className="incident-timeline">{mode.item.updates.map((update, index) =>
        <li key={update.time + ':' + index}><strong>{stateNames[update.state] ?? update.state}</strong> <small>{time(update.time)}</small><p>{update.message}</p></li>)}</ol>}
      {mode.item?.automatic ? <p className="hint">Monitoring updates this incident automatically.</p> :
        <ActionForm label={mode.item ? 'Post update' : 'Post incident'} close={close} submit={async form => {
          const state = field(form, 'state');
          const message = field(form, 'message');
          if (mode.item) await api('/incidents/' + mode.item.id + '/updates', 'POST', { state, message });
          else {
            const [kind, id] = field(form, 'affected').split(':');
            await api('/incidents', 'POST', { title: field(form, 'title'), impact: field(form, 'impact'), state, message, published: true,
              componentId: kind === 'component' ? id : undefined, monitorId: kind === 'monitor' ? id : undefined });
          }
          done();
        }}>
          {!mode.item && <>
            <label>Title<Input name="title" required maxLength={100} /></label>
            <label>Affected component<Dropdown name="affected" defaultValue="page"><Option value="page">Page-wide</Option>
              {services.items.map(item => <Option key={item.id} value={'component:' + item.id}>{item.name}</Option>)}
              {services.monitors.map(item => <Option key={item.id} value={'monitor:' + item.id}>{item.name}</Option>)}
            </Dropdown></label>
            <label>Impact on customers<select className="console-input" name="impact" required defaultValue="">
              <option value="" disabled>Choose impact</option><option value="minor">Minor</option><option value="major">Major</option><option value="maintenance">Maintenance</option>
            </select></label>
            <small>Page-wide incidents appear above services. Individual checks can still pass.</small>
          </>}
          <label>Investigation progress<Dropdown name="state" defaultValue={mode.item?.state ?? 'investigating'}><StateOptions values={incidentStates} /></Dropdown></label>
          <p className="hint">{audience}</p>
          <label>Message<Textarea name="message" rows={4} required maxLength={1500} /></label>
        </ActionForm>}
    </Modal>}
    {mode?.kind === 'preview' && <Modal title="Status page preview" close={close}>
      {!demo && !page.enabled && <ActionForm label="Publish page" close={close} submit={async () => {
        await api('/status-page','PATCH',{enabled:true}); done();
      }}><p>Anyone with the link can read these services and incidents at {page.path}.</p></ActionForm>}
      <section className="demo-preview" data-theme={page.theme}><h2>{page.title}</h2><p>{page.description}</p>
        {[...services.items, ...services.monitors].map(item => <div key={item.id}><strong>{item.name}</strong><Pill state={item.freshness==='stale'&&item.state!=='down'?'stale':item.state} /></div>)}
        <h3>Incident history</h3>{incidents.map(item => <div key={item.id}><strong>{item.title}</strong><Pill state={item.state} />
          <p>{item.updates.at(-1)?.message}</p></div>)}
      </section>
    </Modal>}
  </>;
}
