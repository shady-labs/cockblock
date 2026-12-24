import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemo } from '../src/ui/workspace/demo-model.mjs';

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
