import assert from 'node:assert/strict';
import test from 'node:test';
import {createDemo} from '../src/ui/workspace/demo-model.ts';
import {nearbyReading,unchanged} from '../src/ui/workspace/links.ts';

test('links use stable identities and clear when a target is replaced or removed',()=>{
  const {request}=createDemo();
  const api='/app/api/';
  const read=()=>request(api+'links').items;
  const initial=read().length;
  const [monitor]=request(api+'monitors').items;
  const server=request(api+'servers').items.at(-1);
  const pair={serverId:server.id,monitorId:monitor.id};
  const original=monitor.target;
  const set=(linked,target=request(api+'monitors').items[0].target)=>request(api+'links','POST',{...pair,linked,...(linked?{target}:{})});
  set(true);set(true);
  assert.equal(read().length,initial+1);
  set(false);set(false);
  assert.equal(read().length,initial);
  set(true);
  request(api+'monitors/'+monitor.id,'PATCH',{target:'https://new.example',expectedTarget:monitor.target,replaceTarget:true});
  assert.throws(()=>set(true,original),/Target changed/);
  assert.ok(read().every(row=>row.monitorId!==monitor.id));
  set(true);
  request(api+'servers/'+server.id,'DELETE');
  assert.ok(read().every(row=>row.serverId!==server.id));
  assert.throws(()=>set(true));
  assert.equal(createDemo().request(api+'links').items.length,initial);
});

test('changed targets or missing records cannot inherit a selected link',()=>{
  const row={id:'a',type:'http',name:'api',target:'https://app.example'};
  assert.ok(unchanged(row,{...row,checkedAt:123}));
  for (const other of [undefined,{...row,id:'b'},{...row,name:'old'},{...row,target:'https://other.example'}]) assert.equal(unchanged(row,other),false);
});

test('correlation requires the same monitor and preserves missing telemetry',()=>{
  const host={history:[{time:35000,cpu:80},{time:105000,cpu:36}]};
  const monitor={id:'m',recentChecks:[{time:100000,state:'down'}]};
  assert.equal(nearbyReading(monitor,host,[{monitor:'other',opened:105000}]).sample.cpu,36);
  assert.equal(nearbyReading(monitor,host,[{monitor:'m',opened:165001}]).sample,undefined);
  assert.equal(nearbyReading(monitor,host,[{monitorId:'m',opened:165000}]).sample.cpu,36);
  assert.equal(nearbyReading({id:'m'},host,[]),undefined);
});
