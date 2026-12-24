import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemo } from '../src/ui/workspace/demo-model.ts';

test('an outage in one demo updates only its own monitors, servers, alerts and status page', () => {
  const demo = createDemo();
  const other = createDemo();
  const items = (path, session = demo) => session.request('/app/api/' + path).items;
  demo.toggle();
  assert.equal(items('monitors')[0].status, 'down');
  assert.equal(items('servers')[0].history.at(-1).services.checks[0].code, 503);
  assert.equal(items('incidents')[0].state, 'investigating');
  assert.deepEqual(items('deliveries').map(d => d.event), ['infrastructure', 'down']);
  assert.equal(items('monitors', other)[0].status, 'operational');
  assert.equal(items('deliveries', other).length, 0);
  demo.toggle();
  assert.equal(items('incidents')[0].state, 'resolved');
  assert.equal(items('monitors')[0].status, 'operational');
  assert.deepEqual(items('deliveries').slice(0,2).map(d => d.event), ['infrastructure_recovery', 'recovery']);
});

test('demo edits reset on reload and never fall through to account or provisioning routes', () => {
  const { request } = createDemo();
  const item = request('/app/api/status-page/components','POST',{name:'Uploads',state:'degraded'});
  assert.equal(request('/app/api/status-page/components').items.at(-1).name, 'Uploads');
  assert.ok(!createDemo().request('/app/api/status-page/components').items.some(c => c.name === 'Uploads'));
  request('/app/api/status-page/components/'+item.id,'DELETE');
  assert.throws(()=>request('/app/auth/workspace/link','POST',{}));
  assert.throws(()=>request('/v1/agent/claim','POST',{}));
  const server = request('/app/api/servers','POST',{name:'Edge'});
  assert.ok(!server.code && !server.token);
});

test('demo edits round trip through typed feature handlers', () => {
  const {request} = createDemo();
  const call = (path, method, data) => request('/app/api/' + path, method, data);
  const m = call('monitors','POST',{type:'heartbeat', name:'Build', published:true});
  assert.ok(call('monitors/'+m.id+'/checks').items.length);
  call('monitors/'+m.id,'PATCH',{paused:true});
  assert.equal(call('status-page/components').monitors.at(-1).state, 'paused');
  const hook = call('webhooks','POST',{name:'Release',event:'both',monitorId:m.id,url:'hidden'});
  assert.equal(hook.url,undefined);
  call('webhooks/'+hook.id+'/test','POST');
  assert.equal(call('deliveries').items[0].subscription,hook.id);
  const incident = call('incidents','POST',{title:'Delayed',impact:'minor',state:'investigating',message:'Investigating'});
  call('incidents/'+incident.id+'/updates','POST',{state:'resolved',message:'Restored'});
  assert.equal(call('incidents').items[0].updates.at(-1).state,'resolved');
  call('monitors/'+m.id,'DELETE');
  assert.ok(!call('webhooks').items.some(h => h.id === hook.id));
});
