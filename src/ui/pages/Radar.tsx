import { useEffect, useState } from 'react';
import { BlockGraph } from '../shared/BlockGraph';
import type { RadarItem } from '../shared/contracts';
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
    && Number.isFinite(item.period) && (item.checked === null || Number.isFinite(item.checked))
    && (item.samples === null || Array.isArray(item.samples) && item.samples.every(s => Number.isFinite(s.time)
      && typeof s.state === 'string' && (s.latency === null || Number.isFinite(s.latency))))
    && (item.windows === null || Array.isArray(item.windows) && item.windows.every(w => ranges.includes(w.days)
      && Number.isFinite(w.since) && w.total > 0 && w.passing >= 0 && w.passing <= w.total))
    && (item.incidents === null || Array.isArray(item.incidents) && item.incidents.every(i => Number.isFinite(i.opened)
      && (i.resolved === null || Number.isFinite(i.resolved))));
}

function useRadar() {
  const [items, setItems] = useState<RadarItem[]>();
  const [error, setError] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => {
    let timer: number;
    let controller: AbortController;
    async function refresh() {
      window.clearTimeout(timer);
      controller?.abort();
      if (document.hidden) return;
      controller = new AbortController();
      const { signal } = controller;
      try {
        const data = await request<{items: RadarItem[]}>('/v1/radar', 'GET', undefined,
          AbortSignal.any([signal, AbortSignal.timeout(12000)]));
        if (!Array.isArray(data?.items) || !data.items.every(valid)) throw Error();
        if (!signal.aborted) { setItems(data.items); setError(false); }
      } catch {
        if (!signal.aborted) setError(true);
      } finally {
        if (!signal.aborted) {
          setNow(Date.now());
          timer = window.setTimeout(refresh, 30000);
        }
      }
    }
    void refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller?.abort();
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return { items, error, now };
}

function stateOf(item: RadarItem, now: number) {
  return !item.checked ? 'pending' : now - item.checked > (item.period * 2 + 60) * 1000 ? 'stale' : item.state;
}
function uptime(item: RadarItem, days: number) {
  const window = item.windows?.find(w => w.days === days);
  if (!window) return '—';
  if (window.passing === window.total) return '100%';
  return (Math.floor(10000 * window.passing / window.total) / 100).toFixed(2) + '%';
}
function History({item}: {item: RadarItem}) {
  const samples = item.samples ?? [];
  const peak = Math.max(1, ...samples.map(s => s.latency ?? 0));
  const columns = Array.from({length:24}, (_, i) => {
    const s = samples[samples.length - 24 + i];
    if (!s) return {level:0, tone:'neutral' as const, title:'No sample'};
    const tone = s.state === 'operational' ? 'healthy' as const : s.state === 'down' ? 'down' as const : 'degraded' as const;
    return {tone, level: Math.max(1, (s.latency ?? 0) * 10 / peak), title: date(s.time) + ' · ' + s.state + ' · ' + ms(s.latency)};
  });
  return <BlockGraph columns={columns} label={item.name + ' · last ' + samples.length + ' response times'} />;
}

function Detail({item, now}: {item: RadarItem; now: number}) {
  const samples = item.samples ?? [];
  const latest = samples.at(-1);
  return <>
    <a className="radar-back" href="/radar">← all monitors</a>
    <h1>{item.name}<span /></h1>
    <div className="radar-detail">
      <div className="radar-bar"><strong>{stateOf(item,now)} · {ms(latest?.latency)}</strong>
        <small>{item.checked ? 'Checked ' + date(item.checked) : 'Awaiting first check'}</small></div>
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

export function Radar({path}: {path?:string}) {
  const {items, error, now} = useRadar();
  const [days,setDays] = useState(1);
  const slug = path?.split('/')[2];
  const selected = items?.find(i => i.slug === slug);
  const rows = path ? items : items?.slice(0,4);
  const healthy = items?.filter(i => stateOf(i,now)==='operational').length;
  const latest = Math.max(0,...(items ?? []).map(i => i.checked ?? 0));
  return <section className={'wrap radar '+(path?'radar-page':'radar-mini')} aria-label="down bad radar">
    {!slug && <div className="radar-head">
      <div><div className="radar-tag"><i /> down bad radar</div>
      {path ? <h1>who’s down bad<br/>right now?<span /></h1> : <h2>live checks<span>.</span></h2>}
      {items?.length ? <p>{healthy} of {items.length} operational · {latest ? 'Last check ' + new Date(latest).toLocaleTimeString() : 'Pending'}</p> : null}</div>
      {path ? <Scope items={items ?? []} now={now}/> : <a className="button secondary" href="/radar">View all monitors ↗</a>}
    </div>}
    {error && <p role="alert">Radar unavailable. {items ? 'Showing the last snapshot. ' : ''}Retrying in 30 seconds.</p>}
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
            <div><strong>{uptime(item,days)}</strong><small>{window ? window.total + (window.total === 1 ? ' check' : ' checks') + ' · ' + coverage(window.since,now) : 'No checks'}</small></div><span>↗</span>
          </a>;
        })}
      </div>
    </>)}
    {items && <p className="radar-note">{selected?.windows?.at(-1) && 'First available check ' + date(selected.windows.at(-1)!.since) + '. '}
      Uptime uses observed checks only. Durations show time since the first check in the window. Each graph scales to its own peak. {path && 'These probes measure individual endpoints from one region. Results refresh every 30 seconds.'}</p>}
  </section>;
}
