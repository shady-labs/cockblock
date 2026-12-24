import { memo } from 'react';
import type { RadarItem } from '../shared/contracts';
import { Chart, Ranges, stamp, type Point } from '../shared/charts/Chart';
import { historyPoints, ms, percent, period, ranges, resolution } from './radarHistory';

export type Selection = {days: number; setDays: (days: number) => void};

export function RangePicker({days,setDays}: Selection) {
  return <Ranges options={[0,...ranges].map(d=>[d,period(d)] as const)} value={days} onChange={setDays}/>;
}

export const History = memo(function History({item,days}: {item: RadarItem; days:number}) {
  const points = historyPoints(item,days);
  const peak = Math.max(1, ...points.map(p => p.value?.latency ?? 0));
  const columns = points.map(({start,end,value:v},slot):Point => ({
    key:days ? 'bin'+slot : start ?? 'gap'+slot,
    tone: !v ? 'neutral' : v.state==='operational' ? 'healthy' : v.state==='down' ? 'down' : 'degraded',
    level:v ? Math.max(1,(v.latency ?? 0)*10/peak) : 0,
    stamp:start===undefined?'':stamp(start,end),
    rows:!v ? [['History','No checks']] : days
      ? [['Avg latency',ms(v.latency)],['Uptime',percent(v.passing,v.total)],['Checks',v.total],['Worst state',v.state]]
      : [['Response',ms(v.latency)],['Status',v.state]],
  }));
  return <Chart points={columns} label={item.name+' · '+resolution(days)} className="radar-chart"/>;
});
