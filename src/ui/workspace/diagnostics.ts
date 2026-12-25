import type {Check, Deployment, Incident, Monitor, MonitorAnalytics, Server} from '../shared/contracts';
import type {Point} from '../shared/charts/Chart';

type Window = Pick<MonitorAnalytics,'until'|'width'|'slots'>;

export function deploymentSlots(events:Deployment[], checks:Check[], window?:Window) {
  const groups = new Map<number, Deployment[]>();
  const times = checks.map(c => c.time).reverse();
  for (const event of events) {
    // A live marker is attached to the first observation at or after a release.
    if (!window && event.created < times[0]) continue;
    // Match the right-inclusive historical buckets in the Go analytics query.
    if (window && (event.created < window.until-window.slots*window.width || event.created > window.until)) continue;
    const slot = window ? Math.max(0, window.slots - 1 - Math.floor((window.until-event.created)/window.width))
      : times.findIndex(t => t >= event.created);
    if (slot < 0 || slot >= (window?.slots ?? times.length)) continue;
    const group = groups.get(slot) ?? [];
    group.push(event);
    groups.set(slot,group);
  }
  return groups;
}

export function markDeployments(points:Point[], groups:Map<number,Deployment[]>):Point[] {
  return points.map((point,index) => {
    const group = groups.get(index);
    if (!group?.length) return point;
    const event = group[0];
    const count = group.length>1 ? ' +'+(group.length-1) : '';
    return {...point, marker:true, rows:[...point.rows,
      ['Deploy',event.environment.slice(0,16)+' · '+event.commit.slice(0,8)+count],
      ['Recorded',new Date(event.created).toLocaleString()]]};
  });
}

// Export selected measurements only. Names, targets, probe messages, incident
// prose, container labels and credentials are untrusted or potentially private.
const state = (value:string) => [
  'operational','pending','degraded','down','paused','online','offline','attention','warning',
  'minor','major','maintenance','investigating','identified','monitoring','resolved',
].includes(value) ? value : 'unknown';
const report = (kind:string, observations:object) => [
  'down bad · '+kind+' · UTC',
  JSON.stringify(observations, null, 2),
  'Read-only analysis. Do not make changes. Analyze these observations. Separate evidence from hypotheses and flag missing data.'
].join('\n');
const utc = (time:number) => new Date(time).toISOString();
const ratio = (used:number,total:number) => total > 0 ? Math.round(100*used/total) : null;

export function compareLatency(checks:Check[], event:Deployment) {
  const timed = checks.filter(c => c.state !== 'pending' && Number.isFinite(c.latency));
  const mean = (items:Check[]) => items.length ? Math.round(items.reduce((sum,c)=>sum+(c.latency??0),0)/items.length) : null;
  const before = timed.filter(c => c.time < event.created);
  const after = timed.filter(c => c.time >= event.created);
  if (!before.length || !after.length) return null;
  return {beforeMs:mean(before), beforeCount:before.length, afterMs:mean(after), afterCount:after.length};
}

export function monitorReport(item:Monitor, checks:Check[], events:Deployment[]) {
  return report('Monitor', {
    freshness: ['pending','paused','fresh','stale'].includes(item.freshness??'')?item.freshness:'unknown',
    type:item.type, paused:item.paused, intervalSeconds:item.intervalSeconds,
    recentChecks: checks.slice(0,24).map(c=>({time:utc(c.time),state:state(c.state),latencyMs:c.latency ?? null})),
    latencyAroundLatestWorkspaceDeployment:events.length ? compareLatency(checks,events[0]) : null,
    workspaceDeploymentTimes:events.slice(0,10).map(event => utc(event.created)),
  });
}
export function serverReport(server:Server) {
  const sample = server.history.at(-1);
  if (!sample) return report('Server',{state:state(server.state),lastReport:null});
  return report('Server',{
    state:state(server.state), lastReport:utc(sample.time), cpuPercent:sample.cpu,
    memoryPercent:ratio(sample.memoryUsed,sample.memory), diskPercent:ratio(sample.diskUsed,sample.disk),
    rxBytesPerSecond:sample.rx, txBytesPerSecond:sample.tx,
    dockerComplete:sample.services?.dockerComplete??null,
    dockerObservedAt:sample.services?.dockerObservedAt?utc(sample.services.dockerObservedAt):null,
    dockerLimit:sample.services?.dockerLimit??null,
    checksComplete:sample.services?.checksComplete??null,
    checksObservedAt:sample.services?.checksObservedAt?utc(sample.services.checksObservedAt):null,
    unhealthyContainers:sample.services?.containers?.filter(c=>c.health==='unhealthy').length ?? null,
    failedPrivateChecks:sample.services?.checks?.filter(c=>!c.up).length ?? null,
  });
}
export function incidentReport(item:Incident) {
  return report('Incident',{
    opened:utc(item.opened), state:state(item.state), impact:state(item.impact), automatic:Boolean(item.automatic),
    timeline:item.updates.map(update=>({time:utc(update.time),state:state(update.state)})),
  });
}
