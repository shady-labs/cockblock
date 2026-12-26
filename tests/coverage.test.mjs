import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDemo} from '../src/ui/workspace/demo-model.ts';
import {validEndpoint,checkEnrollment} from '../src/ui/workspace/connection.ts';

test('approval only shows clean endpoints and a verified enrollment outcome',()=>{
  const id='212754fa-4158-4af1-92dc-6fab71ff52ca';
  const grant={id,workspace:'team',client:'machine',name:'example',platform:'linux',environment:'test',
    scopes:['agent:enroll'],expires:Date.now()+300000};
  for(const monitorTarget of ['https://api.example.com','http://example.com:8080/health','api.example.com:443','[2606:4700:4700::1111]:443']){
    assert.ok(validEndpoint(monitorTarget),monitorTarget);
    checkEnrollment({...grant,monitorTarget},id,'team');
    for(const coverage of [{state:'linked',monitorId:'../x'},{state:'unknown'},{state:'linked',monitorId:'1',checkedAt:'y'}]){
      assert.throws(()=>checkEnrollment({...grant,stage:'reported',serverId:id,monitorTarget,coverage},id,'team'));
    }
    assert.throws(()=>checkEnrollment({...grant,monitorTarget,stage:'running',coverage:{state:'linked',monitorId:'x'}},id,'team'));
  }
  for(const target of ['http://localhost:8080','http://127.0.0.1','10.0.0.1:3000','https://example.org/a/../b',
    'https://api.example.org?key=value','https://example.org/#foo','http://user:pw@example.org','test.com:0','http://host.org/ovi_demo']){
    assert.equal(validEndpoint(target),false);
    assert.throws(()=>checkEnrollment({...grant,monitorTarget:target},id,'team'));
  }
});

test('demo coverage reuses the exact monitor without changing visibility or duplicating links',()=>{
  const {request}=createDemo();
  const path='/app/api/';
  const {id:serverId,name:expectedName}=request(path+'servers').items[0];
  const add=(monitorTarget,overrides)=>request(path+'links','POST',{serverId,expectedName,monitorTarget,...overrides});
  const target='https://test.example.org/health';
  const before=request(path+'monitors').items.length;
  assert.throws(()=>add(target,{expectedName:'missing'}));
  const first=add(target);
  assert.equal(first.created,true);
  assert.deepEqual(add(target),{...first,created:false});
  const rows=request(path+'monitors').items;
  assert.equal(rows.length,before+1);
  assert.equal(rows.at(-1).published,false);
  assert.equal(request(path+'links').items.filter(row=>row.monitorId===first.monitorId).length,1);
  assert.throws(()=>add(rows[0].target));
});
