import {Linked} from './Linked';
import {unchanged} from './links';
import { FirstSteps } from './FirstSteps';
import { HttpError, type Request } from '../shared/http';
import { targetIdentity, safeTarget, checkState } from './monitorState';
import { CheckHistory, CheckStrip } from './MonitorAnalytics';
import { Dropdown, Option, Input } from '../shared/controls';
import { useCallback, useEffect, useState } from 'react';
import { ActionForm, CopyValue, Heading, Loading, Modal, Pill, field, time } from '../shared/components';
import type { List, Monitor, Server } from '../shared/contracts';
import type { FeatureProps } from './resources';
import { useResource } from '../shared/useResource';

const visibilityLabels = { private: 'Private', radar: 'Public radar', status: 'Status page', both: 'Status page + public radar' };
function visibilityLabel(item: Monitor) {
  if (item.visibility) return visibilityLabels[item.visibility];
  // Older APIs only report the status-page setting.
  return item.published ? 'Listed on status page' : 'Off status page';
}
const monitorTypes = { http: 'Website', tcp: 'TCP port', heartbeat: 'Scheduled job' };
type Mode = { kind: 'edit' | 'details' | 'delete'; item: Monitor } | { kind: 'new'; seed?:Monitor; server?:string } | { kind: 'heartbeat'; url: string };

function MonitorForm({ api, server, item, seed, separate, pilot, demo, close, save }: {
  api:Request; server?:string; item?: Monitor; seed?:Monitor; separate(item:Monitor):void; pilot: boolean; demo: boolean; close(): void; save(data: object, server?:Server): Promise<void>;
}) {
  const [type, setType] = useState<Monitor['type']>(item?.type ?? seed?.type ?? 'http');
  const load=useCallback((signal:AbortSignal)=>item?Promise.resolve({items:[] as Server[]}):api<List<Server>>('/servers','GET',undefined,signal),[item,api]);
  const {data,error,refresh}=useResource(load,0);
  const [serverId,setServerId]=useState(server ?? '');
  const host=data?.items.find(s=>s.id===serverId);
  const min = pilot ? 120 : 30;
  const [target,setTarget] = useState(item?.target ?? seed?.target ?? '');
  const [name,setName] = useState(item?.name ?? '');
  const changed = item && type!=='heartbeat' && targetIdentity(target,type)!==targetIdentity(item.target??'',type);
  const defaultName = type==='heartbeat'?'': safeTarget(target).split('/')[0].slice(0,80);
  return <ActionForm close={close} label={changed ? 'Replace target' : item ? 'Save monitor' : 'Create monitor'} submit={async data => {
    if(serverId && (!host || error)) throw new Error('Review the linked server before creating the monitor.');
    await save({
    name: field(data, 'name') || defaultName, type,
    ...(changed ? {replaceTarget:true, expectedTarget:item.target} : {}),
    intervalSeconds: Number(field(data, 'intervalSeconds')), failureThreshold: Number(field(data, 'failureThreshold')),
    published: data.has('published'), paused: data.has('paused'),
    ...(type === 'heartbeat' || (item && !changed) ? {} : { target: field(data, 'target') }),
  },host);}}>

    {!item && <label>Monitor type<Dropdown value={type} onValueChange={value => setType(value as Monitor['type'])}>
      {Object.entries(monitorTypes).map(([key, label]) => <Option key={key} value={key}>{label}</Option>)}
    </Dropdown></label>}
    {type !== 'heartbeat' && <label> {type==='http'?'Website URL':'Host and port'}<Input name="target" required maxLength={400} value={target} onChange={e=>setTarget(e.target.value)}
      placeholder={type === 'tcp' ? 'example.com:443' : 'https://example.com/health'} /></label>}
    <label>Display name<Input name="name" required={!defaultName || !!item} maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder={defaultName || 'Nightly backup'} /></label>
    {!item && (serverId || !!data?.items.length) && <label>Link to server
      <select className="console-input" value={serverId} onChange={e=>setServerId(e.target.value)}>
        <option value="">No linked server</option>
        {serverId && !host && <option value={serverId} disabled>{data?'Server unavailable':'Checking server…'}</option>}
        {data?.items.map(s=><option value={s.id} key={s.id}>{s.name} · {s.id.slice(-8)}</option>)}
      </select>
      {host && <small>Only use an externally reachable endpoint for a public probe. Private checks stay on {host.name}.</small>}
      {serverId && data && !host && <small role="alert">Check the intended server and workspace. No selection was substituted.</small>}
    </label>}
    {!item && error && <p role="alert">Servers unavailable. <button type="button" className="button quiet compact" onClick={refresh}>Retry</button></p>}
    {changed && <section key={target} className="quality-warning" aria-live="polite">
      <strong>Replace this endpoint?</strong>
      <p>{safeTarget(item.target)} → {safeTarget(target)}</p>
      <p>Previous checks and server links will be cleared. Wait for recovery if there’s an active automatic incident, or keep its history by creating another monitor.</p>
      <button type="button" className="button secondary" onClick={()=>separate({...item,target})}>Create separate monitor</button>
      <label className="checkbox"><Input type="checkbox" required/>I understand the history will be lost</label>
    </section>}
    {demo && <p className="hint">Demo checks use sample data.</p>}
    {!item && <small>Default · Private · Every {Math.max(60,min)}s · Down after 2 failures</small>}
    <details open={!!item}><summary>Customize timing and visibility</summary>
    <div className="two-fields">
      <label>Interval in seconds<Input name="intervalSeconds" type="number" min={min} max={86400} required defaultValue={item?.intervalSeconds ?? Math.max(60, min)} /></label>
      <label>Failures before alert<Input name="failureThreshold" type="number" min={1} max={10} required defaultValue={item?.failureThreshold ?? 2} /></label>
    </div>
    <label className="checkbox"><Input name="published" type="checkbox" defaultChecked={item?.published} />Show on the public status page</label>
    {(item?.visibility === 'both' || item?.visibility === 'radar') && <p className="hint">This check also appears on public radar. Unchecking the status page alone keeps it on radar. Pause it to stop radar sharing.</p>}
    {item && <label className="checkbox"><Input name="paused" type="checkbox" defaultChecked={item.paused} />Pause checks</label>}
    </details>
  </ActionForm>;
}

export default function Monitors({ api, demo, pilot, revision, command, consumeCommand }: FeatureProps) {
  const load = useCallback((signal: AbortSignal) => api<List<Monitor>>('/monitors?recentChecks=24', 'GET', undefined, signal), [api]);
  const { data, error, refresh } = useResource(load, revision, demo ? 5000 : 20000, true);
  const [mode, setMode] = useState<Mode>();
  const [notice,notify]=useState('');
  useEffect(()=>{
    const open=()=>{
      if(location.hash.split('?')[0]!=='#monitors')return;
      const query=new URLSearchParams(location.hash.split('?')[1]);
      if(query.get('new')==='1'){
        history.replaceState(history.state,'','#monitors');
        setMode({kind:'new',server:query.get('server')??undefined});
      } else if(query.has('monitor')) setRequested(query.get('monitor'));
    };
    open();
    window.addEventListener('hashchange',open);
    return ()=>window.removeEventListener('hashchange',open);
  },[]);
  useEffect(() => {
    if (command === 'new-monitor') {
      setMode({ kind: 'new' });
      consumeCommand?.();
    }
  }, [command, consumeCommand]);
  const close = () => setMode(undefined);
  const monitors = data?.items ?? [];
  const [requested, setRequested] = useState(()=>new URLSearchParams(location.hash.split('?')[1]).get('monitor'));
  useEffect(()=>{
    const item=data?.items.find(m=>m.id===requested);
    if(item){setMode({kind:'details',item});setRequested(null);}
  },[requested,data]);
  const current = mode && 'item' in mode ? monitors.find(m=>m.id===mode.item.id) : undefined;
  const stale = mode && 'item' in mode && (!unchanged(mode.item,current)||error);
  return <>
    {notice && <p role="status">{notice}</p>}
    {requested && data && !monitors.some(m=>m.id===requested) && <p role="alert">That monitor is unavailable in this workspace.</p>}
    {(!data || !!monitors.length) && <Heading title="Monitors" description={monitors.length+' checks · '+monitors.filter(m=>checkState(m)==='operational').length+' operational'}>
      <button className="button primary" onClick={() => setMode({ kind: 'new' })}>New monitor</button>
    </Heading>}
    {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    {!data && !error && <Loading inline label="Loading monitors…" />}
    {data && !monitors.length && <FirstSteps start={()=>setMode({kind:'new'})}/>}
    {!!monitors.length && <section className="card card-body monitor-list" aria-label="Check activity">
      <div className="actions"><small>Latest checks · {demo?'Simulated':error?'Last snapshot':'Auto-refreshing'}</small></div>
      {monitors.map(item=>{
        const state=error&&!item.paused&&item.status!=='down'?'stale':checkState(item);
        const latency=item.recentChecks?.[0]?.latency;
        return <article className="monitor-line" key={item.id}>
          <div><button className="monitor-link" onClick={()=>setMode({kind:'details',item})}>{item.name}</button>
          <small><span className="target-text">{safeTarget(item.target) || 'Scheduled job'}</span>{visibilityLabel(item)}</small></div>
          <CheckStrip checks={item.recentChecks ?? []}/>
          <Pill state={state}/>
          <div>{latency!=null && <strong>{latency} ms</strong>}
            <small>{item.checkedAt?<time title={time(item.checkedAt)}>{Math.max(0,Math.floor((Date.now()-item.checkedAt)/1000))}s ago</time>:item.paused?'Paused':item.type==='heartbeat'?'Waiting for first heartbeat':'Waiting for first check · within '+item.intervalSeconds+'s'}</small>
            {state==='stale' && <small>Overdue · Check scheduling before retrying.</small>}</div>
          <button className="button quiet compact" aria-label={'Edit '+item.name} onClick={()=>setMode({kind:'edit',item})}>Edit</button>
        </article>;
      })}
      <div className="actions">
        <a className="link-inline" href="#alerts">Set up alerts →</a>
        <a className="link-inline" href="#infrastructure">Looking for CPU and memory? View Infrastructure →</a>
      </div>
    </section>}
    {stale && <Modal title="Monitor unavailable" close={close}><p>Review the latest monitor list before continuing.</p></Modal>}
    {!stale && mode?.kind === 'details' && <Modal title={mode.item.name} close={close}>
      <div className="actions"><button className="button secondary" onClick={()=>setMode({kind:'edit',item:mode.item})}>Edit monitor</button>
        <a href={'#alerts?monitor='+encodeURIComponent(mode.item.id)}>Add an alert</a></div>
      <Linked key={mode.item.id} api={api} source={current!} revision={revision} disabled={!!error}/>
      <CheckHistory api={api} item={monitors.find(m=>m.id===mode.item.id)??mode.item} demo={demo} />
      <div className="actions end"><button className="button danger" onClick={() => setMode({ kind: 'delete', item: mode.item })}>Delete monitor</button>
</div>
    </Modal>}
    {!stale && mode?.kind === 'delete' && <Modal title="Delete monitor?" close={close}>
      <ActionForm label="Delete monitor" close={close} submit={async () => { await api('/monitors/' + mode.item.id, 'DELETE'); close(); refresh(); }}>
        <p>This removes {mode.item.name} and its links. Connected servers keep reporting.</p>
      </ActionForm>
    </Modal>}
    {!stale && (mode?.kind === 'new' || mode?.kind === 'edit') && <Modal title={mode.kind === 'new' ? 'New monitor' : 'Edit monitor'} close={close}>
      <MonitorForm api={api} server={mode.kind==='new'?mode.server:undefined} key={mode.kind} seed={mode.kind==='new'?mode.seed:undefined} separate={seed=>setMode({kind:'new',seed})} item={mode.kind === 'edit' ? mode.item : undefined} pilot={pilot} demo={demo} close={close} save={async (payload,host) => {
        notify('');
        if(host){
          const [servers,checks]=await Promise.all([api<List<Server>>('/servers'),api<List<Monitor>>('/monitors')]);
          if(!unchanged(host,servers.items.find(s=>s.id===host.id))) throw new Error('Server changed. Close this form and select the server again.');
          const {target,type}=payload as {target?:string;type:string};
          if(target && checks.items.some(m=>m.type===type && m.target && targetIdentity(m.target,type)===targetIdentity(target,type))) {
            throw new Error('Already monitored. Open the existing monitor and choose Link server.');
          }
        }
        const saved = await api<Monitor>(mode.kind === 'edit' ? '/monitors/' + mode.item.id : '/monitors', mode.kind === 'edit' ? 'PATCH' : 'POST', payload).catch(error=>{
          if(error instanceof HttpError && error.status===409) {
            refresh();
            throw new Error(error.message+' Close and reopen the monitor to review its latest settings.');
          }
          throw error;
        });
        if(host){
          try{
            await api('/links','POST',{serverId:host.id,monitorId:saved.id,target:saved.target ?? "",linked:true});
            notify(saved.name+' linked to '+host.name+'. Review the next check and server report.');
          }catch{
            notify(saved.name+' was created. Link not confirmed. Open this monitor to review its linked servers before retrying.');
          }
        }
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
