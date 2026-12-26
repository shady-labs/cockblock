import {AddCoverage} from './Coverage';
import {useCallback, useEffect, useRef, useState} from 'react';
import type {List, Monitor, Server, ServerSample} from '../shared/contracts';
import {Pill, time} from '../shared/components';
import {errorMessage, type Request} from '../shared/http';
import {useResource} from '../shared/useResource';
import {checkState, safeTarget} from './monitorState';
import {nearbyReading, unchanged, type Association, type Resource, type Event} from './links';

function caption(item:Resource) {
  if ('history' in item) return item.name+' · '+item.id.slice(-8);
  return item.name+' · '+(safeTarget(item.target)||'Scheduled job')+' · '+item.id.slice(-8);
}
function stats(s:ServerSample) {
  return 'CPU '+s.cpu+'%'+(s.memory>0?' · RAM '+Math.round(s.memoryUsed/s.memory*100)+'%':'');
}
function LinkedRow({monitor,server,view,events}:{monitor:Monitor;server:Server;view:Resource;events:Event[]}) {
  const fromServer='history' in view;
  const last=server.history.at(-1);
  const overlap=nearbyReading(monitor,server,events);
  const latency=monitor.recentChecks?.[0]?.latency;
  return <div className="linked-item">
    <div className="actions">
      {fromServer ? <a className="link-inline" href={'#monitors?monitor='+encodeURIComponent(monitor.id)}>{monitor.name}</a>
      : <a className="link-inline" href={'#infrastructure?server='+encodeURIComponent(server.id)}>{server.name}</a>}
      <Pill state={fromServer?checkState(monitor):server.state}/>
      <small>{fromServer ?
        (monitor.checkedAt?(latency!=null?latency+' ms · ':'')+'Checked '+time(monitor.checkedAt):'No checks yet') :
        (last?stats(last)+' · Reported '+time(last.time):'No reports yet')}</small>
    </div>
    {overlap && <small>{overlap.event.label} {time(overlap.event.time)} · {overlap.sample?
      stats(overlap.sample)+' at '+time(overlap.sample.time):'No host reading within 60s'}</small>}
    {fromServer && monitor.status==='down' && <a href={'#alerts?monitor='+encodeURIComponent(monitor.id)}>Review alerts</a>}
  </div>;
}

type Choice = {target: Resource; linked:boolean};
export function Linked({api,source,revision,disabled,pilot=false,demo=false}:{pilot?:boolean;demo?:boolean;api:Request;source:Resource;revision:number;disabled:boolean}) {
  const fromServer='history' in source;
  const group=fromServer?'monitors':'servers';
  const load=useCallback(async(signal:AbortSignal)=>{
    const [links,others] = await Promise.all([
      api<List<Association>>('/links','GET',undefined,signal),
      api<List<Resource>>(fromServer?'/monitors?recentChecks=24':'/servers','GET',undefined,signal)
    ]);
    const selected=new Set(links.items.filter(l=>fromServer?l.serverId===source.id:l.monitorId===source.id)
      .map(l=>fromServer?l.monitorId:l.serverId));
    const events=selected.size ? await api<List<Event>>('/incidents','GET',undefined,signal).catch(()=>undefined) : undefined;
    return {selected,items:others.items,events:events?.items??[]};
  },[api,fromServer,source.id]);
  const {data,error,refresh}=useResource(load,revision,20000);
  const [open,show]=useState(false);
  const [choice,choose]=useState<Choice>();
  const [failure,fail]=useState('');
  const [pending,wait]=useState(false);
  const lifetime=useRef<AbortController>(undefined);
  useEffect(()=>{
    const c=new AbortController();
    lifetime.current=c;
    return ()=>c.abort();
  },[api]);
  const linked=data?.items.filter(x=>data.selected.has(x.id))??[];
  const target=choice?.target;
  const valid=target && data && !disabled && !error &&
    unchanged(target,data.items.find(x=>x.id===target.id)) && data.selected.has(target.id)!==choice.linked;
  async function change() {
    if(!valid || pending || !lifetime.current)return;
    const {signal}=lifetime.current;
    wait(true);fail('');
    try {
      const monitor=fromServer?target:source, server=fromServer?source:target;
      const [checks,hosts]=await Promise.all([
        api<List<Monitor>>('/monitors','GET',undefined,signal),
        api<List<Server>>('/servers','GET',undefined,signal),
      ]);
      if(!unchanged(monitor,checks.items.find(x=>x.id===monitor.id)) ||
          !unchanged(server,hosts.items.find(x=>x.id===server.id))) throw new Error('Selection changed. Review the connection again.');
      signal.throwIfAborted();
      await api('/links','POST',{monitorId:monitor.id,serverId:server.id,linked:choice.linked,target:choice.linked ? (monitor as Monitor).target ?? "" : undefined},signal);
      choose(undefined);show(false);
    } catch(e){fail(errorMessage(e));}
    finally{wait(false);refresh();}
  }
  const latest=fromServer?source.history.at(-1):undefined;
  const observed=latest?.services;
  const names=new Set([...(observed?.checks??[]),...(observed?.containers??[])].map(x=>x.name.toLowerCase()));
  const candidates=data?.items.filter(x=>!data.selected.has(x.id))??[];
  const matches=candidates.filter(x=>names.has(x.name.toLowerCase()));
  const label=fromServer?'Link monitor':'Link server';
  return <section className="linked-panel" aria-label={'Linked '+group}>
    <div className="actions">
      <h3>Linked {group}</h3>
      <button type="button" className="button secondary compact" disabled={pending||disabled||!data||!!error} aria-expanded={open}
        onClick={()=>{show(!open);choose(undefined);fail('');}}>{open?'Cancel':label}</button>
      {fromServer&&latest&&<AddCoverage key={source.id+':'+source.name} server={source} api={api} pilot={pilot} demo={demo}
        disabled={disabled||pending||!!error||!data} refresh={refresh}/>}
      <a className="link-inline" href={fromServer?'#monitors?new=1&server='+encodeURIComponent(source.id):'#infrastructure?new=1'}>
        {fromServer?'Add monitor':'Connect a server'}</a>
    </div>
    {error?<p role="alert">Links unavailable. <button className="button compact secondary" onClick={refresh}>Retry</button></p>:
      !data?<p className="hint">Loading links…</p>:
      !linked.length && <p className="hint">{fromServer?'Link an uptime check to compare availability with host usage.':'Link a server to see CPU and RAM next to this check.'}</p>}
    {open && data && <div className="linked-choices">
      <p className="hint">Choose an existing {fromServer?'monitor':'server'}. Links are private and leave monitoring and visibility unchanged.</p>
      {latest && names.size>0 && <details><summary>Reported services · {names.size}</summary>
        <small>Last report {time(latest.time)} · {[...names].join(', ')}</small>
        <p className="hint">Confirm which public check belongs here. Private endpoints stay on this host.</p>
      </details>}
      {matches.length>0 && <small>Similar names · {matches.map(x=>x.name).join(', ')}. Verify before linking.</small>}
      {!candidates.length?<small>No more {group} to link.</small>:
        <select className="console-input" aria-label={fromServer?'Existing monitor':'Existing server'} disabled={pending}
          value={choice?.linked && valid ? choice.target.id:''}
          onChange={e=>{
            const target=data.items.find(x=>x.id===e.target.value);
            choose(target?{target,linked:true}:undefined);
            fail('');
          }}>
          <option value="">Select {fromServer?'a monitor':'a server'}</option>
          {candidates.map(x=><option key={x.id} value={x.id}>{caption(x)}</option>)}
        </select>}
    </div>}
    {linked.map(other=>{
      const server='history' in source?source:'history' in other?other:undefined;
      const monitor=!('history' in source)?source:!('history' in other)?other:undefined;
      return server && monitor && <div className="linked-row" key={other.id}>
        <LinkedRow view={source} server={server} monitor={monitor} events={data!.events}/>
        <button type="button" className="button quiet compact" aria-label={'Unlink '+other.name} disabled={pending||disabled||!!error}
          onClick={()=>{show(false);choose({target:other,linked:false});fail('');}}>Unlink</button>
      </div>;
    })}
    {choice && <div className="actions">
      <small>{valid?(choice.linked?'Link ':'Unlink ')+caption(target!) + (choice.linked?' to ':' from ')+source.name+'?':'Selection changed. Choose again.'}</small>
      <button type="button" className="button primary compact" disabled={!valid||pending} onClick={change}>{choice.linked?'Confirm link':'Confirm unlink'}</button>
      {!choice.linked && <button type="button" className="button quiet compact" disabled={pending} onClick={()=>{choose(undefined);fail('');}}>Cancel</button>}
    </div>}
    {failure && <p role="alert">{failure}</p>}
  </section>;
}
