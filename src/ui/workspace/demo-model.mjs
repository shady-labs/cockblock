// Per-page data only. Never use credentials, external endpoints or persistent storage.
export function createDemo(initialOutage = false) {
  const workspace = { name:'Orbit Labs', slug:'demo', pilot:true };
  const page = { title:'Orbit Labs', description:'Current service health and incident history.', enabled:true, theme:'light', path:'Local preview' };
  let sequence = 0;
  const id = () => 'demo-' + ++sequence;
  const start = Date.now();
  const monitors = [
    ['Production API','http','https://api.orbit.example/health'],
    ['Storefront','http','https://shop.orbit.example'],
    ['PostgreSQL','tcp','db.orbit.example:5432'],
    ['Daily backup','heartbeat',null]
  ].map(([name,type,target],i) => ({
    id:id(), name,type,target,intervalSeconds:120,failureThreshold:2,published:i<2,paused:false,
    status:'operational',recentChecks:[],checkedAt:start
  }));
  const api = monitors[0];
  const hooks = ['On-call','Infrastructure','Storefront','Daily backup'].map((name,i)=>({
    id:id(),name,event:i===1?'infrastructure':'both',monitor:i>=2?monitors[i-1].id:null,enabled:true
  }));
  const components = ['File storage','Email delivery'].map(name=>({id:id(),name,state:'operational'}));
  const incidents = [];
  const deliveries = [];
  const servers = ['api-mumbai','db-london','cache-singapore','jobs-berlin'].map(name=>({id:id(),name,history:[]}));
  const primary = servers[0];
  const GiB = 2**30;
  let outage = false;
  let current;
  let last = start;
  function check(m,i,time,failed=false) {
    if (m.paused) return;
    const latency = Math.round(65 + 16*i + 17*Math.cos(time/4000+i));
    const state = failed ? 'down' : 'operational';
    const detail = failed ? 'HTTP 503' : m.type==='http' ? 'HTTP 200' : m.type==='tcp' ? 'Connected' : 'Heartbeat received';
    m.checkedAt=time;
    m.status=state;
    m.recentChecks.unshift({time,state,detail,latency});
    m.recentChecks.length=Math.min(20,m.recentChecks.length);
  }
  function sample(server,i,time,high=false) {
    const x=time/30000+i*7;
    const wave = Math.sin(x*.45)+Math.cos(x*.93);
    const cpu=high?96:Math.round(34+i*5+wave*8+6*Math.cos(x*2.7));
    server.state=high?'warning':'online';
    server.history.push({
      time, cpu, kernel:'6.8.0', arch:'amd64', cores:8, uptime:299040+Math.floor((time-start)/1000),
      memory:16*GiB,memoryUsed:Math.round((8+wave*.6)*GiB),disk:160*GiB,diskUsed:Math.round((49+2*Math.cos(x*.13))*GiB),
      rx:Math.round(2380000+710000*wave),tx:Math.round(1200000+320000*Math.sin(x)),
      services:{docker:'ok',config:'ok',containers:['api','redis','worker'].map((name,n)=>({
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
    if(n<=16 && n>16-burst.length) primary.history.at(-1).cpu=burst[16-n];
    if(n<20) monitors.forEach((m,i)=>check(m,i,start-n*120000, i===0 && (n===12 || n===13)));
  }
  function deliver(h,event,detail) {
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
      current={id:id(),title:api.name+' outage',impact:'major',automatic:true,opened:now,monitorId:api.id,updates:[]};
      incidents.unshift(current);
    }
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
  const groups = {'monitors':monitors,'servers':servers,'webhooks':hooks,'status-page/components':components};
  function request(path,method='GET',body={}) {
    if(path==='/app/auth/session')return {user:{name:workspace.name},workspace,workspaces:[workspace]};
    if(!path.startsWith('/app/api/'))throw new Error('This action requires a real workspace.');
    const route=path.slice(9).split('?')[0];
    advance();
    if(route==='status-page') {
      if(method==='PATCH')Object.assign(page,body);
      return page;
    }
    if(route==='status-page/components' && method==='GET')return {items:components,monitors:monitors.filter(m=>m.published).map(m=>({...m,state:m.status}))};
    if(route==='deliveries')return {items:deliveries};
    if(route==='incidents' && method==='GET')return {items:incidents};
    if(route==='incidents' && method==='POST'){
      const opened=Date.now();
      const incident={...body,id:id(),opened,updates:[{...body,time:opened}]};
      incidents.unshift(incident);
      return incident;
    }
    if(route.startsWith('incidents/') && route.endsWith('/updates')){
      const incident=incidents.find(o=>o.id===route.split('/')[1]);
      incident.updates.push({...body,time:Date.now()});
      incident.state=body.state;
      return incident;
    }
    const group=Object.keys(groups).find(key=>route===key || route.startsWith(key+'/'));
    if(!group)throw new Error('Unavailable in the demo.');
    const list=groups[group];
    const [key,verb]=route.slice(group.length+1).split('/');
    if(!key && method==='GET')return {items:list};
    if(!key && method==='POST'){
      const item={...body,id:id()};
      if(list===monitors){item.recentChecks=[];check(item,0,Date.now());}
      if(list===servers){item.history=[];sample(item,0,Date.now());}
      if(list===hooks){delete item.url;item.enabled=true;item.monitor=item.monitorId;}
      list.push(item);
      return item;
    }
    const item=list.find(o=>o.id===key);
    if(!item)throw new Error('Reset the demo to restore this item.');
    if(verb==='checks')return {items:item.recentChecks};
    if(verb==='test')return deliver(item,'test','Simulated delivery');
    if(item===api && outage && (method==='DELETE'||body.paused||body.published===false))throw new Error('Restore the API first.');
    if(method==='DELETE'){
      list.splice(list.indexOf(item),1);
      if(list===monitors) for(const hook of [...hooks])if(hook.monitor===key)hooks.splice(hooks.indexOf(hook),1);
      return;
    }
    if(method==='PATCH'){
      Object.assign(item,body);
      if(list===monitors)item.status=item.paused?'paused':item===api && outage?'down':'operational';
      return item;
    }
    throw new Error('Unavailable in the demo.');
  }
  return {request,toggle,get outage(){return outage;}};
}
