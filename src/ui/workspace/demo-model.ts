import type { DeveloperOverview, Check, Delivery, Incident, Method, Monitor, Page, Server, Service, Webhook } from '../shared/contracts';

type DemoMonitor = Monitor & {recentChecks: Check[]};

function required(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Enter a valid value.');
  return value;
}

// Per-page data only. Never use credentials, external endpoints or persistent storage.
export function createDemo(initialOutage = false) {
  const workspace = { name:'Orbit Labs', slug:'demo', pilot:true };
  const page: Page = { title:'Orbit Labs', description:'Current service health and incident history.', enabled:true, theme:'light', path:'Local preview' };
  let sequence = 0;
  const id = () => 'demo-' + ++sequence;
  const start = Date.now();
  const developer: DeveloperOverview = {
    keys:[{id:id(),name:'Local assistant',client:'mcp',scopes:['monitors:read','incidents:read'],created:start-86400000,expires:start+604800000,lastUsed:start-30000,revoked:null}],
    audit:[],
    deployments:[{id:id(),environment:'production',commit:'4e82fa3',created:start-1620000}]
  };
  developer.audit.push({keyId:developer.keys[0].id,name:'Local assistant',action:'GET /v1/monitors',created:start-30000});
  const seeds: [string, Monitor["type"], string?][] = [
    ['Production API','http','https://api.orbit.example/health'],
    ['Storefront','http','https://shop.orbit.example'],
    ['PostgreSQL','tcp','db.orbit.example:5432'],
    ['Daily backup','heartbeat']
  ];
  const monitors: DemoMonitor[] = seeds.map(([name,type,target],i) => ({
    id:id(), name,type,target,intervalSeconds:120,failureThreshold:2,published:i<2,paused:false,
    status:'operational',recentChecks:[],checkedAt:start
  }));
  const api = monitors[0];
  const hooks: Webhook[] = ['On-call','Infrastructure','Storefront','Daily backup'].map((name,i)=>({
    id:id(),name,event:i===1?'infrastructure':'both',monitor:i>=2?monitors[i-1].id:undefined,enabled:true
  }));
  const components: Service[] = ['File storage','Email delivery'].map(name=>({id:id(),name,state:'operational'}));
  const incidents: Incident[] = [];
  const deliveries: Delivery[] = [];
  const servers: Server[] = ['api-mumbai','db-london','cache-singapore','jobs-berlin'].map(name=>({id:id(),name,state:'pending',history:[]}));
  const primary = servers[0];
  let links = [{monitorId:api.id,serverId:primary.id},{monitorId:monitors[2].id,serverId:servers[1].id}];
  const GiB = 2**30;
  let outage = false;
  let current: Incident | undefined;
  let last = start;
  function check(m: DemoMonitor,i: number,time: number,failed=false) {
    if (m.paused) return;
    const latency = Math.round(65 + 16*i + 17*Math.cos(time/4000+i));
    const state = failed ? 'down' : 'operational';
    const detail = failed ? 'HTTP 503' : m.type==='http' ? 'HTTP 200' : m.type==='tcp' ? 'Connected' : 'Heartbeat received';
    m.checkedAt=time;
    m.status=state;
    m.recentChecks.unshift({time,state,detail,latency});
    m.recentChecks.length=Math.min(20,m.recentChecks.length);
  }
  function sample(server: Server,i: number,time: number,high=false) {
    const x=time/30000+i*7;
    const wave = Math.sin(x*.45)+Math.cos(x*.93);
    const cpu=high?96:Math.round(34+i*5+wave*8+6*Math.cos(x*2.7));
    server.state=high?'warning':'online';
    server.agent ??= {managed:true,kind:'docker',version:'v1.4.0',state:'current',checkedAt:time,updatedAt:time};
    server.updatePolicy ??= {automatic:true,pin:'',windowUTC:'',checkId:0};
    server.history.push({
      time, cpu, kernel:'6.8.0', arch:'amd64', cores:8, uptime:299040+Math.floor((time-start)/1000),
      memory:16*GiB,memoryUsed:Math.round((8+wave*.6)*GiB),disk:160*GiB,diskUsed:Math.round((49+2*Math.cos(x*.13))*GiB),
      rx:Math.round(2380000+710000*wave),tx:Math.round(1200000+320000*Math.sin(x)),
      services:{docker:'ok',config:'ok',dockerComplete:true,checksComplete:true,checksObservedAt:time,dockerObservedAt:time,dockerLimit:50,containers:['api','redis','worker'].map((name,n)=>({
        name,state:'running',health:n===0 && high?'unhealthy':'healthy'
      })),checks:[
        {name:'api-health',type:'http',up:!high,code:high?503:200,latency:high?458:23},
        {name:'redis',type:'tcp',up:true,latency:3}
      ]}
    });
    if(server.history.length>60)server.history.shift();
  }
  // A past burst in the simulated history shows warning, critical and recovery colors.
  const burst = [72, 81, 94, 91, 79, 70];
  for(let n=59;n>=0;n--) {
    servers.forEach((s,i)=>sample(s,i,start-n*30000));
    if(n<=16 && n>16-burst.length) primary.history.at(-1)!.cpu=burst[16-n];
    if(n<20) monitors.forEach((m,i)=>check(m,i,start-n*120000, i===0 && (n===12 || n===13)));
  }
  function deliver(h: Webhook,event: string,detail: string) {
    deliveries.unshift({subscription:h.id,event,state:'delivered',detail,created:Date.now()});
    deliveries.length=Math.min(25,deliveries.length);
  }
  function toggle(){
    const now=Date.now();
    outage=!outage;
    if(!monitors.includes(api)) monitors.unshift(api);
    if(!servers.includes(primary)) servers.unshift(primary);
    Object.assign(api,{published:true,paused:false});
    check(api,0,now,outage);
    if(servers.includes(primary)) sample(primary,0,now,outage);
    const state=outage?'investigating':'resolved';
    const message=outage?'API requests are returning HTTP 503. We are investigating.':'API requests are succeeding again.';
    if(outage){
      current={id:id(),title:api.name+' outage',impact:'major',state,automatic:true,opened:now,monitorId:api.id,updates:[]};
      incidents.unshift(current);
    }
    if (!current) throw new Error('No active outage.');
    current.state=state;
    current.updates.push({state,message,time:now});
    for(const hook of hooks){
      if(!hook.enabled || (hook.monitor && hook.monitor!==api.id)) continue;
      const infra=hook.event==='infrastructure';
      if(infra && !servers.includes(primary)) continue;
      const event=infra?(outage?'infrastructure':'infrastructure_recovery'):(outage?'down':'recovery');
      if(infra || hook.event==='both' || hook.event===event) deliver(hook,event,infra?(outage?'CPU ≥ 90%':'All clear'):message);
    }
    return outage;
  }
  incidents.push({id:id(),title:'Delayed email delivery',impact:'minor',state:'resolved',componentId:components[1].id,
    opened:start-7200000,updates:[
      {time:start-7200000,state:'investigating',message:'Delivery of account emails is delayed.'},
      {time:start-6600000,state:'resolved',message:'The queue has cleared. All pending messages have been delivered.'}
    ]});
  if(initialOutage) toggle();
  function advance(){
    const now=Date.now();
    if(now-last<4000)return;
    last=now;
    monitors.forEach((m,i)=>check(m,i,now,m===api && outage));
    servers.forEach((s,i)=>sample(s,i,now,s===primary && outage));
  }
  function request(path: string, method: Method='GET', payload: object={}) {
    if (path === '/app/auth/session') return {user:{name:workspace.name},workspace,workspaces:[workspace]};
    if (!path.startsWith('/app/api/')) throw new Error('This action requires a real workspace.');
    const route = path.slice(9).split('?')[0];
    advance();
    const body: Record<string, unknown> = {...payload};
    const text = (key: string) => required(body[key]);
    if (route === 'links') {
      if (method==='GET') return {items:links};
      if(method==='POST'&&body.monitorTarget!==undefined){
        const server=servers.find(s=>s.id===body.serverId&&s.name===body.expectedName);
        if(!server?.history.length)throw new Error('Check the selected server.');
        const target=text('monitorTarget');
        const type=target.includes('://')?'http':'tcp';
        const key=type==='http'?new URL(target).href:target;
        const matches=monitors.filter(m=>m.type===type&&m.target&&(type==='http'?new URL(m.target).href:m.target)===key);
        if(matches.length>1||matches[0]?.paused||matches[0]?.published)throw new Error('Review the existing monitor.');
        let monitor=matches[0];
        if(!monitor){
          monitor={name:type==='http'?new URL(target).host:target,id:id(),type,target,intervalSeconds:120,
            failureThreshold:2,paused:false,published:false,status:'pending',recentChecks:[]};
          check(monitor,0,Date.now());
          monitors.push(monitor);
        }
        if(!links.some(l=>l.serverId===server.id&&l.monitorId===monitor.id))links.push({serverId:server.id,monitorId:monitor.id});
        return {state:'linked',monitorId:monitor.id,created:!matches.length};
      }
      const monitorId=text('monitorId'), serverId=text('serverId');
      if (method!=='POST'||typeof body.linked!=='boolean'||!monitors.some(m=>m.id===monitorId)||!servers.some(s=>s.id===serverId)) {
        throw new Error('Review the selected monitor and server.');
      }
      if(body.linked && body.target!==(monitors.find(m=>m.id===monitorId)?.target ?? '')) {
        throw new Error('Target changed. Review this monitor again.');
      }
      links=links.filter(row=>row.monitorId!==monitorId||row.serverId!==serverId);
      if(body.linked) links.push({monitorId,serverId});
      return;
    }
    if (route === 'workspace' && method === 'GET') return workspace;
    if (route === 'developers/activity' && method==='GET') return {
      events:[{id:'sample-1',client:'mcp',actor:'Local assistant',tool:'list_monitors',created:start-30000,
        outcome:'success',decision:'allowed',planId:null}],
      plans:[],nextCursor:'',writesEnabled:false
    };
    if (route === 'developers' && method === 'GET') return developer;
    if (route === 'developers' && method === 'POST') {
      const created = Date.now();
      const key = {id:id(),name:text('name'),scopes:Array.isArray(body.scopes)?body.scopes.map(required):[],
        created,expires:created+Number(body.expiresInDays)*86400000,lastUsed:null,revoked:null};
      developer.keys.unshift(key);
      developer.audit.unshift({keyId:key.id,name:key.name,action:'Created',created});
      return {key,token:'demo-only-'+key.id};
    }
    if (route.startsWith('developers/') && method === 'DELETE') {
      const key = developer.keys.find(item=>item.id===route.split('/')[1]);
      if (!key) throw new Error('Key unavailable.');
      key.revoked = Date.now();
      developer.audit.unshift({keyId:key.id,name:key.name,action:'Revoked',created:key.revoked});
      return;
    }
    if (route === 'deployments' && method === 'GET') return {items:developer.deployments};
    if (route === 'deployments' && method === 'POST') {
      const event = {id:id(),environment:text('environment'),commit:text('commit'),created:Date.now()};
      developer.deployments.unshift(event);
      return event;
    }
    if (route === 'status-page') {
      if (method === 'PATCH') {
        if (typeof body.title === 'string') page.title = body.title;
        if (typeof body.description === 'string') page.description = body.description;
        if (typeof body.enabled === 'boolean') page.enabled = body.enabled;
        if (body.theme === 'light' || body.theme === 'graphite') page.theme = body.theme;
      }
      return page;
    }
    if (route === 'status-page/components' && method === 'GET') {
      return {items:components, monitors:monitors.filter(m=>m.published).map(m=>({...m,state:m.status}))};
    }
    if (route === 'deliveries') return {items:deliveries};
    if (route === 'incidents' && method === 'GET') return {items:incidents};
    if (route === 'incidents' && method === 'POST') {
      const opened = Date.now(), state = text('state');
      const incident: Incident = {
        id:id(), title:text('title'), impact:text('impact'), state, opened,
        componentId: typeof body.componentId === 'string' ? body.componentId : undefined,
        monitorId: typeof body.monitorId === 'string' ? body.monitorId : undefined,
        updates:[{state, message:text('message'), time:opened}],
      };
      incidents.unshift(incident);
      return incident;
    }
    if (route.startsWith('incidents/') && route.endsWith('/updates')) {
      const incident = incidents.find(o=>o.id===route.split('/')[1]);
      if (!incident) throw new Error('Incident unavailable.');
      const state = text('state');
      incident.updates.push({state, message:text('message'), time:Date.now()});
      incident.state = state;
      return incident;
    }

    const component = route === 'status-page/components' || route.startsWith('status-page/components/');
    const [group,key,verb] = (component ? route.slice('status-page/'.length) : route).split('/');
    const list = group === 'components' ? components : group === 'monitors' ? monitors
      : group === 'servers' ? servers : group === 'webhooks' ? hooks : undefined;
    if (!list) throw new Error('Unavailable in the demo.');
    if (!key && method === 'GET') return {items:list};
    if (!key && method === 'POST') {
      const base = {name:text('name'), id:id()};
      if (group === 'monitors') {
        const type = body.type;
        if (type !== 'http' && type !== 'tcp' && type !== 'heartbeat') throw new Error('Unknown monitor type.');
        const monitor: DemoMonitor = {...base,type, recentChecks:[], paused:false, status:'pending',
          target:type==='heartbeat' ? undefined : text('target'), published:body.published===true,
          intervalSeconds:Number(body.intervalSeconds ?? 120), failureThreshold:Number(body.failureThreshold ?? 2)};
        check(monitor,0,Date.now());
        monitors.push(monitor);
        return monitor;
      }
      if (group === 'servers') {
        const server: Server = {...base, state:'pending', history:[]};
        sample(server,0,Date.now());
        servers.push(server);
        return server;
      }
      if (group === 'webhooks') {
        const hook: Webhook = {...base, event:text('event'), enabled:true,
          monitor:typeof body.monitorId === 'string' ? body.monitorId : undefined};
        hooks.push(hook);
        return hook;
      }
      const item = {...base, state:text('state')};
      components.push(item);
      return item;
    }
    const index = list.findIndex(o=>o.id===key);
    const item = list[index];
    if (!item) throw new Error('Reset the demo to restore this item.');
    if (verb==='updates' && method==='POST' && 'history' in item && item.updatePolicy && item.agent) {
      if (body.check === true) {
        item.agent.checkedAt = item.agent.checkId = item.updatePolicy.checkId = Date.now();
      } else {
        Object.assign(item.updatePolicy,{automatic:body.automatic===true,pin:body.pin,windowUTC:body.windowUTC});
      }
      return item.updatePolicy;
    }
    if (verb === 'checks' && 'recentChecks' in item) return {items:item.recentChecks};
    if (verb === 'test' && 'event' in item) return deliver(item,'test','Simulated delivery');
    if (item===api && outage && (method==='DELETE'||body.paused||body.published===false)) throw new Error('Restore the API first.');
    if (method === 'DELETE') {
      list.splice(index,1);
      links=links.filter(row=>row.monitorId!==key&&row.serverId!==key);
      if (list===monitors) for (const hook of [...hooks]) if (hook.monitor===key) hooks.splice(hooks.indexOf(hook),1);
      return;
    }
    if (method === 'PATCH') {
      if ('recentChecks' in item && typeof body.target==='string' && item.target!==body.target) {
        if (item===api && outage) throw new Error('Restore the API before changing its target.');
        if (body.replaceTarget!==true || body.expectedTarget!==item.target) throw new Error('Review target changes before replacing this monitor.');
        links=links.filter(row=>row.monitorId!==key);
        item.recentChecks=[];
        item.checkedAt=undefined;
      }
      if (typeof body.name === 'string') item.name = body.name;
      if ('recentChecks' in item) {
        if (typeof body.target === 'string') item.target = body.target;
        if (typeof body.paused === 'boolean') item.paused = body.paused;
        if (typeof body.published === 'boolean') item.published = body.published;
        if (typeof body.intervalSeconds === 'number') item.intervalSeconds = body.intervalSeconds;
        if (typeof body.failureThreshold === 'number') item.failureThreshold = body.failureThreshold;
        item.status = item.paused ? 'paused' : !item.checkedAt?'pending':item===api && outage ? 'down' : 'operational';
      }
      if ('enabled' in item && typeof body.enabled === 'boolean') item.enabled = body.enabled;
      if ('state' in item && typeof body.state === 'string') item.state = body.state;
      return item;
    }
    throw new Error('Unavailable in the demo.');
  }
  return {request,toggle,get outage(){return outage;}};
}
