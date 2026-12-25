import { useCallback, useEffect, useState } from 'react';
import { Chart, Ranges, type Point } from '../shared/charts/Chart';
import { useResource } from '../shared/useResource';
import { HttpError, makeRequest } from '../shared/http';
import type { StatusSnapshot, Service, Incident } from '../shared/contracts';
import { stateNames } from '../shared/components';

const dayMs = 86400000;
const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

function summary({ components, incidents }: StatusSnapshot) {
  const open = incidents.filter(item => item.state !== 'resolved');
  if (components.some(item => item.state === 'down') || open.some(item => item.impact === 'major')) return ['down', 'Service disruption'];
  if (components.some(item => item.state === 'degraded') || open.some(item => item.impact === 'minor')) return ['degraded', 'Some services are degraded'];
  if (components.some(item => item.state === 'maintenance') || open.some(item => item.impact === 'maintenance')) return ['maintenance', 'Maintenance in progress'];
  if (components.some(item => item.state === 'stale')) return ['pending','Some checks are overdue'];
  if (components.some(item => item.state === 'pending')) return ['pending', 'Waiting for service checks'];
  if (components.some(item => item.state === 'paused')) return ['pending', 'Some checks are paused'];
  if (components.some(item => item.state === 'operational')) return ['operational', 'All services operational'];
  return ['pending', 'Service status unavailable'];
}

function percentage(value: number) {
  return value === 100 ? '100%' : value > 99.995 ? '>99.99%' : value.toFixed(2) + '%';
}

const request = makeRequest();
const utc = (time:number) => new Date(time).toISOString().slice(0,16).replace('T',' ')+' UTC';

function History({ item, today, days }: { item: Service; today:number; days:number }) {
  const w = item.windows?.find(entry=>entry.days===days);
  const count = days===1 ? 24 : days===7 ? 28 : days;
  const width = days*dayMs/count;
  const start = w ? w.until-days*dayMs : (today-days+1)*dayMs;
  const points = Array.from({length:count},(_,slot):Point=>{
    const bin = w?.buckets.find(b=>b.slot===slot);
    const legacy = !item.windows && days===90;
    const value = bin ? 100*bin.passing/bin.total : legacy ? item.daily?.[today-89+slot] : undefined;
    const time = start+slot*width;
    return {
      level:value==null?null:value===100?10:Math.max(1,10-Math.ceil(10*Math.sqrt(1-value/100))),
      tone:bin && bin.passing<bin.total || value===0?'down':bin?.degraded || value!=null && value<100?'degraded':'healthy',
      stamp:legacy?dateLabel.format(time)+' UTC':utc(time)+' – '+utc(time+width),
      rows:value==null?[['History','No checks']]:bin?[['Uptime',percentage(value)],['Checks',bin.total],['Failed',bin.total-bin.passing]]:[['Uptime',percentage(value)]],
    };
  });
  const uptime=w?(w.total?100*w.passing/w.total:null):days===90?item.uptime:null;
  return <>
    <Chart key={days} points={points} label={item.name+' uptime'} className="history"/>
    {w && <small>{w.total} checks · {days===1?'24h':days+'d'}{w.since && w.observed ? ' · '+utc(w.since)+' – '+utc(w.observed):''}</small>}
    <div className="history-scale"><span>{dateLabel.format(start)}</span>
      <strong>{uptime==null?'No check history':percentage(uptime)+' uptime'}</strong><span>Today</span></div>
  </>;
}

function Timestamp({ time }: { time: number }) {
  const iso = new Date(time).toISOString();
  return <time dateTime={iso}>{dateLabel.format(time)}, {iso.slice(0, 4)} · {iso.slice(11, 16)} UTC</time>;
}

function Notice({ item, affected }: { item: Incident; affected?: string }) {
  const updates = [...item.updates].sort((a, b) => b.time - a.time);
  const id = item.id && 'incident-' + encodeURIComponent(item.id);
  const resolved = item.state === 'resolved';
  const timeline = (list:typeof updates) => <ol>{list.map((update, index) =>
    <li key={index}>
      <div className="update"><strong>{stateNames[update.state] ?? update.state}</strong><Timestamp time={update.time} /></div>
      <p>{update.message}</p>
    </li>)}</ol>;
  return <article className="incident" id={id}>
    <div className="row">
      <h3>{id ? <a href={'#' + id}>{item.title}</a> : item.title}</h3>
      <span className={'pill ' + item.state}>{stateNames[item.state] ?? item.state}</span>
    </div>
    <div className="meta">
      {affected && <span>{'Affected component · ' + affected}</span>}
      {item.opened != null && <span>Opened <Timestamp time={item.opened} /></span>}
    </div>
    {updates.length > 0 && (resolved
      ? <details><summary>{updates.length} {updates.length === 1 ? 'update' : 'updates'}</summary>{timeline(updates)}</details>
      : <>{timeline(updates.slice(0,1))}{updates.length>1 && <details><summary>Earlier updates</summary>{timeline(updates.slice(1))}</details>}</>)}
  </article>;
}

export function Status({ page:initial, slug }: { page: StatusSnapshot; slug: string }) {
  const [days,setDays] = useState(90);
  const load = useCallback((signal:AbortSignal)=>request<StatusSnapshot>('/status/'+encodeURIComponent(slug)+'/data?history=1','GET',undefined,signal).catch(error=>{
    if(error instanceof HttpError && error.status===404)return null;
    throw error;
  }),[slug]);
  const {data,error}=useResource(load,0,30000);
  const snapshot=data ?? initial;
  const tick=data ? Date.now() : Date.parse(snapshot.updatedAt);
  const page={...snapshot, components:snapshot.components.map(item=>{
    if(item.source==='manual'||item.state==='down'||item.state==='paused')return item;
    const stale=item.freshness==='stale'||(item.checkedAt&&item.intervalSeconds&&tick-item.checkedAt>(item.intervalSeconds+90)*1000);
    return stale||error ? {...item,state:'stale'} : item;
  })};
  useEffect(()=>{
    document.documentElement.dataset.theme=page.theme;
    document.title=page.title+' · Service status';
  },[page.theme,page.title]);
  if(data===null)return <main><h1>Page unavailable</h1></main>;
  const timestamp = Date.parse(page.updatedAt);
  const today = Math.floor(timestamp / dayMs);
  const [tone, headline] = summary(page);
  const names = new Map(page.components.map(item => [item.id, item.name]));
  const active = page.incidents.filter(item => item.state !== 'resolved');
  const past = page.incidents.filter(item => item.state === 'resolved');
  const healthy = page.components.filter(item => item.state === 'operational').length;
  const notice = (item: Incident, index: number) =>
    <Notice key={item.id ?? index} item={item} affected={item.componentId ? names.get(item.componentId) : undefined} />;
  return <main>
    <header>
      <div className="row eyebrow"><span>Service status</span><div>{error ? "Stale · retrying" : data ? "Page refreshed" : "Snapshot"} <Timestamp time={timestamp} /></div></div>
      <h1 className="page-heading">{page.title}</h1>
      {page.description && <p>{page.description}</p>}
    </header>
    <div className={'summary ' + tone}>
      <svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32">
        <path d="M0 17H8L12 5L18 27L23 13L26 17H32" fill="none" stroke="currentColor" strokeWidth="3" />
      </svg>
      <div><strong>{headline}</strong>
        <div className="counts">
          {page.components.length > 0 && <span>{healthy} of {page.components.length} operational</span>}
          <span>{active.length || 'No'} active {active.length === 1 ? 'incident' : 'incidents'}</span>
        </div>
      </div>
    </div>
    {active.length > 0 && <section>
      <h2 className="card-title">Active incidents</h2>{active.some(i=>!i.componentId&&!i.monitorId)&&healthy===page.components.length&&healthy>0 && <p>Page-wide incident · Individual services are operational.</p>}{active.map(notice)}
    </section>}
    <section>
      <h2 className="card-title row">Services
        {page.components.some(item => item.source !== 'manual') && <small>{days===1 ? "24 hours" : days+" days"} · UTC</small>}
      </h2>
      {page.components.some(i=>i.source!=='manual') && <Ranges options={[[1,'24h'],[7,'7d'],[30,'30d'],[90,'90d']]} value={days} onChange={setDays}/>}
      {page.components.length ? <ul>{page.components.map(item =>
        <li className="component" key={item.id}>
          <div className="row"><strong>{item.name}</strong>
            <span className={'pill ' + item.state}>{item.state === 'down' ? 'Unavailable' : stateNames[item.state] ?? item.state}</span>
          </div>
          {item.source !== 'manual' && item.checkedAt && <small>Last check · <Timestamp time={item.checkedAt}/>{item.freshness==='stale'?' · Overdue':''}</small>}
          {item.source !== 'manual' && <History item={item} today={today} days={days} />}
        </li>)}</ul> : <p>No services published.</p>}
    </section>
    <section>
      <h2 className="card-title">Incident history</h2>
      {past.length ? past.map(notice) : <p>No resolved incidents to show.</p>}
    </section>
    <footer><span className="signature">Powered by down bad</span>
      <a href={'/status/' + encodeURIComponent(slug) + '/data'}>Status API ↗</a></footer>
  </main>;
}
