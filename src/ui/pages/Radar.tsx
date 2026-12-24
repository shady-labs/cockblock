import { memo, useEffect, useState } from 'react';
import { BlockGraph } from '../shared/BlockGraph';
import { refreshSeconds, stateOf, timing } from './radarTime';
import { usePreferences } from '../shared/preferences';
import type { RadarFeed, RadarItem } from '../shared/contracts';
import { useResource } from '../shared/useResource';
import { makeRequest } from '../shared/http';

const request = makeRequest();
const ranges = [1, 7, 30, 90];
function coverage(since: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - since) / 60000));
  if (minutes < 1) return '<1m';
  if (minutes < 60) return minutes + 'm';
  if (minutes < 1440) return Math.floor(minutes/60) + 'h';
  return Math.floor(minutes/1440) + 'd';
}
const period = (days: number) => days === 1 ? '24h' : days + 'd';
const date = (time: number) => new Date(time).toLocaleString(undefined, {dateStyle:'medium', timeStyle:'short'});
const ms = (n?: number | null) => n == null ? '—' : n + ' ms';

function valid(item: RadarItem) {
  return item && /^[a-z0-9-]+$/.test(item.slug) && typeof item.name === 'string' && typeof item.state === 'string'
    && Number.isFinite(item.period) && item.period > 0 && (item.nextDue === undefined || Number.isFinite(item.nextDue)) && (item.checked === null || Number.isFinite(item.checked))
    && (item.samples === null || Array.isArray(item.samples) && item.samples.every(s => Number.isFinite(s.time)
      && typeof s.state === 'string' && (s.latency === null || Number.isFinite(s.latency))))
    && (item.windows === null || Array.isArray(item.windows) && item.windows.every(w => ranges.includes(w.days)
      && Number.isFinite(w.since) && w.total > 0 && w.passing >= 0 && w.passing <= w.total))
    && (item.incidents === null || Array.isArray(item.incidents) && item.incidents.every(i => Number.isFinite(i.opened)
      && (i.resolved === null || Number.isFinite(i.resolved))));
}

async function loadRadar(signal: AbortSignal) {
  const data = await request<RadarFeed>('/v1/radar', 'GET', undefined,
    AbortSignal.any([signal, AbortSignal.timeout(9000)]));
  if (!Array.isArray(data?.items) || !data.items.every(valid)) throw new Error('Invalid radar response');
  const received = Date.now();
  return { items: data.items, offset: Number.isFinite(data.serverTime) ? Number(data.serverTime) - received : 0 };
}

export function useRadar() {
  const { data, error } = useResource(loadRadar, 0, refreshSeconds * 1000);
  return { items: data?.items, offset: data?.offset ?? 0, error };
}
type Feed = ReturnType<typeof useRadar>;

// Update clocks locally, independently of the shared network request.
function useNow(offset: number) {
  const [time, setTime] = useState(0);
  useEffect(() => {
    const tick = () => setTime(Date.now());
    let timer: number | undefined;
    function resume() {
      window.clearInterval(timer);
      if (!document.hidden) {
        tick();
        timer = window.setInterval(tick, 1000);
      }
    }
    resume();
    document.addEventListener('visibilitychange', resume);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', resume);
    };
  }, []);
  return time + offset;
}

function uptime(item: RadarItem, days: number) {
  const window = item.windows?.find(w => w.days === days);
  if (!window) return '—';
  if (window.passing === window.total) return '100%';
  return (Math.floor(10000 * window.passing / window.total) / 100).toFixed(2) + '%';
}
const History = memo(function History({item}: {item: RadarItem}) {
  const samples = item.samples ?? [];
  const peak = Math.max(1, ...samples.map(s => s.latency ?? 0));
  const columns = Array.from({length:24}, (_, i) => {
    const s = samples[samples.length - 24 + i];
    if (!s) return {level:0, tone:'neutral' as const, title:'No sample'};
    const tone = s.state === 'operational' ? 'healthy' as const : s.state === 'down' ? 'down' as const : 'degraded' as const;
    return {key: String(s.time), tone, level: Math.max(1, (s.latency ?? 0) * 10 / peak), title: date(s.time) + ' · ' + s.state + ' · ' + ms(s.latency)};
  });
  return <BlockGraph columns={columns} label={item.name + ' · last ' + samples.length + ' response times'} />;
});

export function RadarHero({feed}: {feed: Feed}) {
  const now = useNow(feed.offset);
  const {theme, setTheme} = usePreferences();
  const item = feed.items?.find(row => row.slug === 'down-bad');
  const state = item ? stateOf(item, now) : 'pending';
  const label = feed.error ? (item ? 'Last snapshot' : 'Offline') : !feed.items ? 'Connecting' :
    !item ? 'Unavailable' : state === 'stale' ? 'Stale' : state === 'pending' ? 'Pending' : 'Live';
  const samples = item?.samples ?? [];
  const times = samples.flatMap(s => s.latency == null ? [] : [s.latency]).sort((a,b) => a-b);
  return <section className="showcase" aria-label="Live gateway monitor">
    <div className="stage">
      <div className="stage-top"><span data-live={label === 'Live'}><i />{label} / HTTPS</span>
        <div className="switch">{(['light','graphite'] as const).map(t =>
          <button key={t} aria-pressed={theme === t} onClick={() => setTheme(t)}>{t === 'light' ? 'Light' : 'Graphite'}</button>)}</div>
      </div>
      <div className="readout"><div>down bad gateway {item && <small data-state={state}>{state}</small>}</div>
        <strong id="latency">{ms(samples.at(-1)?.latency)}</strong></div>
      <div className="graph">{item ? <History item={item}/> : <span>{label === 'Connecting' ? 'Loading checks…' : 'Gateway data unavailable'}</span>}</div>
      <div className="scale"><span>{samples.length} checks</span><span>{item && timing(item,now)}</span></div>
      <div className="gateway-stats">
        <div>24h uptime<strong>{item ? uptime(item,1) : '—'}</strong></div>
        <div>Fastest<strong>{ms(times[0])}</strong></div>
        <div>Slowest<strong>{ms(times.at(-1))}</strong></div>
      </div>
      <div className="pane-footer"><a href="/radar/down-bad">Check history ↗</a><a href="/demo?outage=1">Simulate outage ↗</a></div>
    </div>
  </section>;
}

function Detail({item, now}: {item: RadarItem; now: number}) {
  const samples = item.samples ?? [];
  const latest = samples.at(-1);
  return <>
    <a className="radar-back" href="/radar">← all monitors</a>
    <h1>{item.name}<span /></h1>
    <div className="radar-detail">
      <div className="radar-bar"><strong>{stateOf(item,now)} · {ms(latest?.latency)}</strong>
        <small>{timing(item,now)}</small></div>
      <History item={item} />
      <div className="radar-bar"><small>{samples.length} recent HTTPS checks</small><small>Every {item.period}s</small></div>
    </div>
    <div className="radar-stats">{ranges.map(days => {
      const w = item.windows?.find(w => w.days === days);
      return <div key={days}><small>{period(days)} uptime</small><strong>{uptime(item,days)}</strong>
        <small>{w ? w.passing + ' / ' + w.total + ' passing' : 'No data'}</small></div>;
    })}</div>
    <h3>Outages and recoveries · 90d</h3>
    {item.incidents?.length ? item.incidents.map(i => <div className="radar-bar" key={i.opened}>
      <span>Down · {date(i.opened)}</span><span>{i.resolved ? 'Recovered · ' + date(i.resolved) : 'Ongoing'}</span>
    </div>) : <p>No automatic outages recorded in the available history.</p>}
    <details><summary>Recent checks ({samples.length})</summary>
      {samples.slice().reverse().map(s => <div className="radar-bar" key={s.time}><time>{date(s.time)}</time><span>{s.state} · {ms(s.latency)}</span></div>)}
    </details>
  </>;
}

function Scope({items, now}: {items: RadarItem[]; now:number}) {
  return <svg className="scope" viewBox="-105 -105 210 210" aria-hidden="true">
    {[22,44,66,88,98].map(r => <circle key={r} r={r} fill="none" stroke="var(--line-strong)" strokeDasharray={r===98?'1 4':undefined}/>)}
    <path d="M-100 0H100M0 -100V100" stroke="var(--line-strong)" />
    <g className="sweep"><path d="M0 0L0 -88A88 88 0 0 1 76 -44Z" fill="var(--graph)" opacity=".12"/>
    <path d="M0 0L76 -44" stroke="var(--graph)" strokeWidth="2"/></g>
    {items.map((item,i) => {
      const a = 2.4*i+.5, r=30+(i*23)%52;
      return <rect key={item.slug} x={Math.cos(a)*r-4} y={Math.sin(a)*r-4} width="8" height="8" stroke="var(--text)" strokeWidth=".5"
        data-tone={stateOf(item,now)==='operational'?'healthy':stateOf(item,now)==='down'?'down':'degraded'} fill="var(--plot)"/>;
    })}
  </svg>;
}

export function Radar({path,feed}: {path?:string; feed: Feed}) {
  const {items,error} = feed;
  const now = useNow(feed.offset);
  const live = items?.some(i => !['pending','stale'].includes(stateOf(i,now))) && !error;
  const [days,setDays] = useState(1);
  const slug = path?.split('/')[2];
  const selected = items?.find(i => i.slug === slug);
  const rows = path ? items : items?.slice(0,4);
  const healthy = items?.filter(i => stateOf(i,now)==='operational').length;
  const latest = Math.max(0,...(items ?? []).map(i => i.checked ?? 0));
  return <section className={'wrap radar '+(path?'radar-page':'radar-mini')} aria-label="down bad radar">
    {!slug && <div className="radar-head">
      <div><div className="radar-tag" data-live={!!live}><i /> down bad radar {live && '· Live'}</div>
      {path ? <h1>who’s down bad<br/>right now?<span /></h1> : <h2>live checks<span>.</span></h2>}
      {items?.length ? <p>{healthy} of {items.length} operational · {latest ? 'Last check ' + new Date(latest).toLocaleTimeString() : 'Pending'}</p> : null}</div>
      {path ? <Scope items={items ?? []} now={now}/> : <a className="button secondary" href="/radar">View all monitors ↗</a>}
    </div>}
    {error && <p role="alert">Radar unavailable. {items ? 'Showing the last snapshot. ' : ''}Retrying in {refreshSeconds} seconds.</p>}
    {!items && !error && <p role="status">Loading live checks…</p>}
    {items && (slug ? selected ? <Detail item={selected} now={now}/> : <p>Monitor unavailable. <a href="/radar">View radar →</a></p>
      : !items.length ? <p>No active radar monitors.</p> : <>
      {path && <div className="radar-bar"><strong>Service availability</strong><div role="group" aria-label="Uptime window">
        {ranges.map(d => <button key={d} aria-pressed={days===d} onClick={()=>setDays(d)}>{period(d)}</button>)}
      </div></div>}
      <div className="radar-list">
        <div className="radar-row radar-labels"><span>Service</span><span>Recent checks</span><span>Response</span><span>{period(days)} uptime</span><span/></div>
        {rows?.map(item => {
          const status = stateOf(item, now);
          const window = item.windows?.find(w => w.days === days);
          return <a className="radar-row" key={item.slug} href={'/radar/'+item.slug}>
            <div><strong>{item.name}</strong><small data-state={status}><i/>{status}</small></div>
            <History item={item}/><b>{ms(item.samples?.at(-1)?.latency)}</b>
            <div><strong>{uptime(item,days)}</strong><small>{window ? window.total + (window.total === 1 ? ' check' : ' checks') + ' · ' + coverage(window.since,now) : 'No checks'}</small></div><span>↗</span><small className="check-clock">{timing(item,now)}</small>
          </a>;
        })}
      </div>
    </>)}
    {items && <p className="radar-note">{selected?.windows?.at(-1) && 'First available check ' + date(selected.windows.at(-1)!.since) + '. '}
      Uptime uses observed checks only. Durations show time since the first check in the window. Each graph scales to its own peak. {path && 'These probes measure individual endpoints from one region. Results refresh every 10 seconds.'}</p>}
  </section>;
}
