import { memo, useState } from 'react';
import { BlockGraph } from '../shared/BlockGraph';
import type { RadarItem } from '../shared/contracts';
import { historyPoints, ms, percent, period, ranges, resolution } from './radarHistory';

export type Selection = {days: number; setDays: (days: number) => void};

export function RangePicker({days,setDays}: Selection) {
  return <div className="time-picker" role="group" aria-label="Graph timeframe">
    {[0,...ranges].map(d => <button key={d} aria-pressed={days===d} onClick={()=>setDays(d)}>{period(d)}</button>)}
  </div>;
}

const stamp = (time: number) => new Date(time).toLocaleString(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
export const History = memo(function History({item,days}: {item: RadarItem; days:number}) {
  const points = historyPoints(item,days);
  const peak = Math.max(1, ...points.map(p => p.value?.latency ?? 0));
  const columns = points.map(({start,value:v},slot) => {
    if (!v) return {level:0, tone:'neutral' as const};
    const tone = v.state === 'operational' ? 'healthy' as const : v.state === 'down' ? 'down' as const : 'degraded' as const;
    return {key: days ? 'bin'+slot : String(start), tone, level: Math.max(1,(v.latency ?? 0)*10/peak)};
  });
  const [active, setActive] = useState<number | null>(null);
  const last = points.length - 1;
  const index = Math.min(active ?? last,last);
  const {start,end,value} = points[index];
  const when = start === undefined ? '' : stamp(start) + (end ? ' – ' + stamp(end) : '');
  const summary = value ? [value.state, (days ? 'Avg ' : '') + ms(value.latency),
    percent(value.passing,value.total)+' uptime', value.total + (value.total===1?' check':' checks')].join(' · ') : 'No checks';
  function inspect(event: React.PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    setActive(Math.max(0,Math.min(last,Math.floor((event.clientX-bounds.left)/bounds.width*points.length))));
  }
  return <div className="radar-chart" tabIndex={0} role="slider" aria-label={item.name+' · '+resolution(days)}
    aria-valuemin={1} aria-valuemax={last+1} aria-valuenow={index+1} aria-valuetext={when+' '+summary}
    onFocus={()=>setActive(v=>v ?? last)} onBlur={()=>setActive(null)}
    onPointerMove={inspect} onPointerDown={inspect} onPointerLeave={e=>{if(e.pointerType==='mouse')setActive(null)}}
    onKeyDown={e=>{
      const keys: Record<string,number> = {ArrowRight:index+1,ArrowUp:index+1,ArrowLeft:index-1,ArrowDown:index-1,Home:0,End:last};
      if(e.key==='Escape') setActive(null);
      if(Object.hasOwn(keys,e.key)) {
        e.preventDefault();
        setActive(Math.max(0,Math.min(last,keys[e.key])));
      }
    }}>
    <BlockGraph columns={columns} />
    {active!==null && <>
      <svg className="slot-marker" aria-hidden="true" viewBox={'0 0 '+points.length+' 1'} preserveAspectRatio="none">
        <rect x={index} y="0" width="1" height="1"/>
      </svg>
      <span className="slot-note" aria-hidden="true">{when && <strong>{when}</strong>}{summary}</span>
    </>}
  </div>;
});
