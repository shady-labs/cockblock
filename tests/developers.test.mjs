import assert from 'node:assert/strict';
import test from 'node:test';
import {unlink} from 'node:fs/promises';
import {build} from 'esbuild';
import {createDemo} from '../src/ui/workspace/demo-model.ts';
import {compareLatency, deploymentSlots, markDeployments, incidentReport, serverReport, monitorReport} from '../src/ui/workspace/diagnostics.ts';

test('developer demo issues only local examples, audits revocation and resets releases', () => {
  const {request} = createDemo();
  const path = '/app/api/developers';
  const issued = request(path,'POST',{name:'My tool',scopes:['monitors:read'],expiresInDays:3});
  assert.match(issued.token,/^demo-only-/);
  assert.equal(issued.key.expires-issued.key.created,3*86400000);
  assert.equal(request(path).keys[0].name,'My tool');
  assert.ok(!JSON.stringify(request(path)).includes(issued.token));
  request(path+'/'+issued.key.id,'DELETE');
  assert.ok(request(path).keys[0].revoked);
  assert.equal(request(path).audit[0].keyId,issued.key.id);
  const deployment = request('/app/api/deployments','POST',{environment:'test',commit:'e0b123'});
  assert.equal(request(path).deployments[0].id,deployment.id);
  const clean = createDemo().request(path);
  assert.ok(!clean.deployments.some(d=>d.commit==='e0b123'));
  assert.ok(!clean.keys.some(k=>k.name==='My tool'));
  assert.throws(()=>request('/mcp'));
});

test('deployment marks follow the first subsequent check or the analytics range without inventing readings', () => {
  const events = [9,10,11,19,20,30].map(created=>({created,environment:'preview',commit:'e0b123'}));
  const live = deploymentSlots(events,[{time:20},{time:10}]);
  assert.deepEqual([...live.values()].map(group=>group.map(d=>d.created)),[[10],[11,19,20]]);
  const grouped = deploymentSlots(events,[],{slots:2,width:10,until:30});
  assert.deepEqual([...grouped.values()].map(group=>group.map(d=>d.created)),[[10,11,19,20],[30]]);
  const [first] = markDeployments([{level:null,rows:[]}],grouped);
  assert.equal(first.marker,true);
  assert.equal(first.level,null);
  assert.match(first.rows[0][1],/preview.*e0b123.*\+3/);
});

test('diagnostics omit free text, addresses, labels and secrets and retain observed values', () => {
  const secret='untrusted payload';
  const monitor = monitorReport({name:secret,type:'http',target:secret,heartbeatPath:secret},
    [{time:100,state:'down',detail:secret,latency:83}],[]);
  const server = serverReport({name:secret,code:secret,state:'online',history:[{
    time:100,cpu:84,memory:0,disk:0,services:{containers:[{name:secret,health:'unhealthy'}],checks:[{name:secret,up:false}]}
  }]});
  const incident = incidentReport({opened:1,title:secret,state:'resolved',updates:[{state:'identified',message:secret,time:100}]});
  for (const report of [monitor,server,incident]) assert.match(report,/Read-only analysis. Do not make changes/);
  assert.ok(!(monitor+server+incident).includes(secret));
  assert.match(monitor,/"latencyMs": 83/);
  assert.match(server,/"failedPrivateChecks": 1/);
  assert.match(incident,/identified/);
});

test('the explorer accepts only scoped tokens and same-origin read routes without session cookies', async t => {
  const outfile = 'dist/developer-http-'+process.pid+'.mjs';
  await build({entryPoints:['src/ui/shared/http.ts'],outfile,bundle:true,format:'esm'});
  t.after(()=>unlink(outfile));
  const {inspectDeveloperApi} = await import('../'+outfile);
  const token = 'dbk_'+'x'.repeat(43);
  const calls = [];
  t.mock.method(globalThis,'fetch',async(path, options)=>{
    calls.push({path,options});
    return Response.json({jsonrpc:'2.0',result:{tools:[{name:'list_monitors'}]}});
  });
  await assert.rejects(inspectDeveloperApi('https://example.com/v1/monitors',token));
  await assert.rejects(inspectDeveloperApi('/v1/monitors','ovl_'+'x'.repeat(43)));
  await assert.rejects(inspectDeveloperApi('/v1/monitors/123/check',token));
  assert.equal(calls.length,0);
  await inspectDeveloperApi('/v1/monitors',token);
  assert.deepEqual(await inspectDeveloperApi('/mcp',token),{tools:['list_monitors']});
  assert.equal(calls[0].options.method,'GET');
  assert.equal(JSON.parse(calls[1].options.body).method,'tools/list');
  for (const {options} of calls) {
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    assert.equal(options.headers.Authorization,'Bearer '+token);
  }
});

test('only compare timed observations on both sides of a deployment', () => {
  const before = {time:20,state:'operational',latency:50};
  const after = {time:30,state:'degraded',latency:200};
  const event = {created:30};
  assert.equal(compareLatency([after], event),null);
  assert.deepEqual(compareLatency([before,after,{time:12,state:'down'},{time:32,state:'pending',latency:0}], event),
    {beforeCount:1,beforeMs:50,afterCount:1,afterMs:200});
});

test('a retired dashboard drops late reads, rejects stale writes and isolates the next workspace', async t => {
  const outfile='dist/scope-'+process.pid+'.mjs';
  await build({entryPoints:['src/ui/shared/http.ts'],outfile,bundle:true,format:'esm'});
  t.after(()=>unlink(outfile));
  const {makeRequest,guardRequest,inspectDeveloperApi}=await import('../'+outfile);
  const calls=[];
  let status=200;
  let pending;
  t.mock.method(globalThis,'fetch',async (path,options)=>{
    calls.push({path,options});
    if (path.endsWith('/slow')) return new Promise(resolve=>{pending=resolve});
    if (path.startsWith('/app/api/')) return new Response('invalid',{status,headers:{'Content-Type':'application/json'}});
    return Response.json({items:[]},{status});
  });
  const first=new AbortController();
  const alpha=guardRequest(makeRequest(undefined,'alpha'),first.signal,()=>first.abort());
  const late=alpha('/app/api/slow');
  first.abort();
  pending(Response.json({items:['first workspace']}));
  await assert.rejects(late,{name:'AbortError'});
  await assert.rejects(alpha('/app/api/incidents','POST',{}),{name:'AbortError'});
  assert.equal(calls.length,1);
  assert.equal(calls[0].options.signal.aborted,true);
  assert.equal(calls[0].options.headers['X-Downbad-Workspace'],'alpha');

  for (status of [401,403]) {
    const next=new AbortController();
    const beta=guardRequest(makeRequest(undefined,'beta'),next.signal,()=>next.abort());
    await assert.rejects(beta('/app/api/monitors'),{status});
    assert.equal(calls.at(-1).options.headers['X-Downbad-Workspace'],'beta');
    assert.equal(next.signal.aborted,true);
    await assert.rejects(beta('/app/api/monitors','DELETE'),{name:'AbortError'});
    const token='dbk_'+'z'.repeat(43);
    await assert.rejects(inspectDeveloperApi('/v1/monitors',token,new AbortController().signal),
      status===401 ? /expired, invalid or revoked/ : /required read scope/);
  }
});

test('browser consent accepts only the expected client, request and selected workspace', async()=>{
  const {requestID,checkGrant}=await import('../src/ui/workspace/connection.ts');
  const id='00000000-0000-4000-8000-000000000001';
  const grant={id,client:'cli',scopes:['monitors:read'],workspace:'alpha',environment:'test',expires:Date.now()+5000,grantMinutes:60};
  assert.equal(requestID('#developers?request='+id),id);
  for (const value of ['../api','',id+'&code=xxx',id+'?extra','%2f']) assert.equal(requestID('#developers?request='+value),'invalid');
  assert.equal(requestID('#monitors?request='+id),'');
  assert.equal(checkGrant(grant,id,'alpha'),grant);
  for(const bad of [{workspace:'beta'},{client:'unknown'},{id:'other'},{scopes:[]},{expires:null}])
    assert.throws(()=>checkGrant({...grant,...bad},id,'alpha'));
});

test('assistant activity in the demo stays synthetic and non-writable',()=>{
  const {request}=createDemo();
  const path='/app/api/developers/activity';
  assert.equal(request(path).writesEnabled,false);
  assert.equal(request(path).events[0].outcome,'success');
  assert.throws(()=>request('/app/api/developers/plans/fake','POST',{}));
});

test('only active pending proposals count, including at the expiry boundary', async () => {
  const {pendingPlans} = await import('../src/ui/workspace/connection.ts');
  const plans=['pending','expired','revoked','cancelled','applied','stale'].map(state=>({state,expires:20}));
  plans.push({state:'pending',expires:10});
  assert.equal(pendingPlans(plans,9).length,2);
  assert.deepEqual(pendingPlans(plans,10),[plans[0]]);
  assert.deepEqual(pendingPlans(plans,20),[]);
});
