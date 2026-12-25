import { usageTone } from '../shared/BlockGraph';
import { Chart, Ranges, stamp, type Point } from '../shared/charts/Chart';
import { usePreferences } from '../shared/preferences';
import { useResource } from '../shared/useResource';
import { systems } from './installation';
import { useCallback, useState } from 'react';
import type { ServerSample, MetricHistory } from '../shared/contracts';
import type { Request } from '../shared/http';
import { Loading, Pill, Table, time } from '../shared/components';

const ratio = (used:number,total:number) => total>0 ? 100*used/total : 0;
const bytes=(n:number)=>new Intl.NumberFormat(undefined,{style:'unit',unit:'gigabyte',maximumFractionDigits:1}).format(n/1e9);
const values=(s:ServerSample)=>[s.cpu,ratio(s.memoryUsed,s.memory),ratio(s.diskUsed,s.disk),s.rx/1000,s.tx/1000];
const periods:Record<string,[number,number]>={'1m':[30,2],'5m':[30,10],'10m':[30,20],'15m':[30,30],'1h':[120,30],'6h':[600,36],'24h':[3600,24],'7d':[21600,28],'30d':[86400,30],'90d':[86400,90]};
const options=['Live',...Object.keys(periods)].map(s=>[s,s] as const);

function localHistory(history:ServerSample[],span:string):MetricHistory {
  const [seconds,slots]=periods[span];
  const width=seconds*1000;
  const until=(Math.floor(Date.now()/width)+1)*width;
  const items:MetricHistory['items']=[];
  for(const s of history){
    const t=Math.floor(s.time/width)*width;
    if(t<until-slots*width || t>=until)continue;
    const row=items.find(i=>i.time===t);
    const nums=values(s);
    if(!row)items.push({time:t,count:1,sums:nums,peaks:[...nums]});
    else {
      row.count++;
      nums.forEach((n,i)=>{row.sums[i]+=n;row.peaks[i]=Math.max(row.peaks[i],n)});
    }
  }
  return {until,width,slots,items};
}

export function ServerMetrics({ sample,history,live,api,server }: {
  sample:ServerSample; history:ServerSample[]; live:boolean; api?:Request; server?:string;
}) {
  const mode=usePreferences(s=>s.graphStyle);
  const setMode=usePreferences(s=>s.setGraphStyle);
  const [span,setSpan]=useState('Live');
  const load=useCallback(async(signal:AbortSignal)=>{
    if(!api || span==='Live')return null;
    const result=await api<MetricHistory>('/servers/'+server+'/history?range='+span,'GET',undefined,signal);
    return {result,span,server};
  },[api,server,span]);
  const {data,error}=useResource(load,0,api && span!=='Live'?30000:undefined);
  const grouped=span==='Live'?null:api?(data?.server===server && data?.span===span?data.result:null):localHistory(history,span);
  const items=span==='Live'?history.slice(-24).map(s=>({time:s.time,count:1,sums:values(s),peaks:values(s)})):grouped?.items??[];
  const slots=grouped?Array.from({length:grouped.slots},(_,i)=>grouped.until-(grouped.slots-i)*grouped.width):items.map(i=>i.time);
  const current=values(sample);
  const services=sample.services;
  const docker = !live || services?.docker==='stale'||services?.dockerIssue==='stale'||(services?.dockerObservedAt && Date.now()-services.dockerObservedAt>150000)?'Stale':
    services?.docker==='limited'?'Limited':services?.dockerComplete==null?'Unknown coverage':
    services.dockerComplete?'Complete':services.dockerIssue && services.dockerIssue!=='none'?services.dockerIssue:'Incomplete';
  const checks = services?.checksComplete==null?'Unknown coverage':!live?'Stale':
    services.checksComplete?'Complete':services.checksIssue && services.checksIssue!=='none'?services.checksIssue:'Incomplete';
  const failed = services?.checks.filter(c=>!c.up) ?? [];
  const uptime=Math.floor(sample.uptime/3600);
  const details=['Processor utilization',bytes(sample.memoryUsed)+' of '+bytes(sample.memory),bytes(sample.diskUsed)+' of '+bytes(sample.disk),'Received per second','Sent per second'];
  const count=items.reduce((a,b)=>a+b.count,0);
  const waiting=api && span!=='Live' && !grouped;
  return <>
    {failed.length>0 && <p className="quality-warning" role="status">{checks==='Complete'?'Failing checks':'Last reported failures'} · {failed.map(c=>c.name).join(', ')}</p>}
    {services && (docker!=='Complete'||checks!=='Complete') && <p className="hint">Docker · {docker} · Private checks · {checks}. Missing results don’t confirm recovery.</p>}
    <div className="telemetry-header">
      <div><h3>Telemetry</h3><p className="hint">{systems[sample.os ?? 'linux'].label} {sample.kernel} · {sample.arch} · Up {uptime}h {Math.floor(sample.uptime/60)%60}m</p></div>
      <div className="chart-mode" role="group" aria-label="Graph style">
        <button className="button compact" aria-pressed={mode==='blocks'} onClick={()=>setMode('blocks')}>Blocks</button>
        <button className="button compact" aria-pressed={mode==='line'} onClick={()=>setMode('line')}>Line</button>
      </div>
    </div>
    <details><summary>Graph colors</summary><div className="metric-key" aria-label="Graph colors">
      <span data-tone="healthy">Normal &lt;70%</span><span data-tone="degraded">Warning 70–89.9%</span>
      <span data-tone="down">Critical ≥90%</span><span data-tone="neutral">Network rate</span>
    </div></details>
    <div className="telemetry-window"><Ranges options={options} value={span} onChange={setSpan}/>
      <small className="hint">{live?'Latest on the right':'Stale · last report shown'} · {span==='Live'?'Last 24 reports':'Averages colored by peak usage'}</small>
    </div>
    {error && <p role="alert">History refresh failed. Retrying in 30 seconds.</p>}
    {waiting ? !error && <Loading inline label="Loading history…" /> : <div className="telemetry-grid">
      {['CPU','Memory','Disk','Network in','Network out'].map((title,k)=>{
        const format=(n:number)=>k<3?Math.round(n*10)/10+'%':Math.round(n*10)/10+' kB/s';
        const tone=(n:number)=>k<3?usageTone(n):'neutral';
        const max=k<3?100:Math.max(1,...items.map(i=>i.sums[k]/i.count));
        const points=slots.map((t):Point=>{
          const row=items.find(i=>i.time===t);
          const value=row?row.sums[k]/row.count:0;
          return {key:t,stamp:stamp(t,grouped?t+grouped.width:undefined),tone:row?tone(row.peaks[k]):'neutral',
            level:row?value/max*10:null,rows:!row?[[title,'No samples']]:grouped?
              [['Average',format(value)],['Peak',format(row.peaks[k])],['Reports',row.count]]:[[title,format(value)]]};
        });
        const average=items.reduce((n,row)=>n+row.sums[k],0)/count;
        return <section className="card metric-tile" key={title}>
          <header><h3>{title}</h3><strong data-tone={tone(current[k])}>{span!=='Live' && <small>Latest </small>}{format(current[k])}</strong></header>
          <p className="hint">{details[k]}</p>
          <Chart key={span} points={points} label={title+' · '+span} className="metric-plot" animate={live && !grouped} line={mode==='line'}/>
          <footer><span>{count} {count===1?'sample':'samples'}</span><span>{count?'Avg '+format(average)+' · Peak '+format(Math.max(...items.map(i=>i.peaks[k]))):'No reports'}</span></footer>
        </section>;
      })}
    </div>}
    {services ? <div className="service-stack">
      <details><summary><strong>Docker</strong><span>{services.containers.length} containers · {docker} {services.dockerLimit && '· Limit '+services.dockerLimit}</span></summary>
        <p>{services.dockerObservedAt?'Observed '+time(services.dockerObservedAt):'Observation time unknown'} · {services.docker}</p>
        {services.containers.length===0 && docker==='Complete' ? <p>No containers found.</p> : <Table title={docker==='Complete'?'Docker containers':'Last reported containers'} columns={['Container', 'State', 'Health']} rows={services.containers.map(item => ({
          id: item.name, cells: [item.name, item.state, item.health],
        }))} />}
      </details>
      <details><summary><strong>Private checks</strong><span>{services.checks.length} checks · {checks}</span></summary>
        <p>{services.checksObservedAt?'Observed '+time(services.checksObservedAt):'Observation time unknown'} · Configuration {services.config}</p>
        <Table title={checks==='Complete'?'Private checks':'Last reported checks'} columns={['Check', 'Protocol', 'Result', 'Latency']} rows={services.checks.map(item => ({
          id: item.name, cells: [item.name, item.type.toUpperCase(), <Pill state={checks==='Complete' ? (item.up ? 'operational' : 'down') : 'stale'} />, item.latency + ' ms'],
        }))} />
      </details>
    </div> : <p><a className="link-inline" href="/docs#private">Agent setup for Docker and private checks</a></p>}
  </>;
}
