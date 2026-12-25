import assert from 'node:assert/strict';
import test from 'node:test';
import {checkState, safeTarget, targetIdentity} from '../src/ui/workspace/monitorState.ts';
import {statusHtml} from '../dist/render.mjs';
import {serverReport} from '../src/ui/workspace/diagnostics.ts';

test('target consent treats a default port as equivalent without exposing query values',()=>{
  assert.equal(targetIdentity('https://EXAMPLE.com:443','http'),targetIdentity('https://example.com/','http'));
  assert.notEqual(targetIdentity('https://example.com/a','http'),targetIdentity('https://example.com/b','http'));
  assert.equal(safeTarget('https://user:secret@example.org/check?key=hidden#private'),'example.org/check?…');
  assert.equal(safeTarget('db.example.org:5432'),'db.example.org:5432');
});
test('scheduler grace, pending, paused and active outages are distinct',()=>{
  const m={intervalSeconds:60,status:'operational',checkedAt:1000};
  assert.equal(checkState(m,151000),'operational');
  assert.equal(checkState(m,151001),'stale');
  assert.equal(checkState({...m,paused:true},151001),'paused');
  assert.equal(checkState({...m,status:'down'},151001),'down');
  assert.equal(checkState({...m,checkedAt:null},151001),'pending');
});
test('public freshness is independent from a newly rendered page and manual state',()=>{
  const render=component=>statusHtml({theme:'light',title:'Orbit',updatedAt:new Date(200000).toISOString(),incidents:[],
    components:[{id:'app',name:'Test',state:'operational',checkedAt:1000,intervalSeconds:60,...component}]},'pilot');
  assert.match(render({}),/Some checks are overdue/);
  assert.match(render({source:'manual'}),/All services operational/);
  assert.match(render({state:'down'}),/Service disruption/);
  assert.match(render({checkedAt:200000}),/All services operational/);
});
test('assistant diagnostics retain partial coverage without private service identifiers',()=>{
  const report=serverReport({state:'online',history:[{time:200000,services:{dockerComplete:false,dockerLimit:50,
    checksComplete:false,containers:[{name:'private-name',health:'unhealthy'}],checks:[]}}]});
  assert.match(report,/"dockerComplete": false/);
  assert.match(report,/"checksComplete": false/);
  assert.doesNotMatch(report,/private-name/);
});
