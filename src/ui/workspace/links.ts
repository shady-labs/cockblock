import type { Server, Monitor, Incident, ServerSample } from '../shared/contracts';
export type Association = {monitorId:string;serverId:string};
export type Resource = Server | Monitor;
export type Event = Incident & {monitor?:string|null};
export function unchanged(row:Resource, current?:Resource) {
  return current?.id === row.id && current.name === row.name &&
    ('history' in row ? 'history' in current : !('history' in current) && row.type===current.type && row.target===current.target);
}

export function nearbyReading(monitor:Monitor, server:Server, incidents:Event[]) {
  const incident=incidents.filter(i=>(i.monitor ?? i.monitorId)===monitor.id)
    .sort((a,b)=>b.opened-a.opened)[0];
  const failure=monitor.recentChecks?.find(c=>c.state==='down'||c.state==='degraded');
  const event = incident && incident.opened >= (failure?.time ?? 0)
    ? {label:'Incident opened',time:incident.opened}
    : failure && {label:failure.state==='down'?'Failed check':'Slow check',time:failure.time};
  if (!event) return;
  // Never infer causes or substitute a current reading for a historical gap.
  const age=(r:ServerSample)=>Math.abs(event.time-r.time);
  const sample=server.history.reduce<ServerSample|undefined>((best,r)=>
    age(r)<=60_000 && (!best || age(r)<age(best)) ? r : best,undefined);
  return {event,sample};
}
