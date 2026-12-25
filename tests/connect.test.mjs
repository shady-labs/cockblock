import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {build} from 'esbuild';
import {createSite} from '../src/site.mjs';
import {checkEnrollment,enrollmentID} from '../src/ui/workspace/connection.ts';

const id='212754fa-4158-4af1-92dc-6fab71ff52ca';
const grant={id,workspace:'team',client:'machine',name:'PC',platform:'windows',environment:'test',
  scopes:['agent:enroll'],expires:Date.now()+300000};

test('only the no-store connect page allows loopback installer requests', async t=>{
  const server=createSite('http://localhost:1').listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await once(server,'listening');
  const base='http://127.0.0.1:'+server.address().port;
  const page=await fetch(base+'/connect');
  assert.match(await page.text(),/data-page="connect"/);
  assert.equal(page.headers.get('cache-control'),'no-store');
  assert.equal(page.headers.get('referrer-policy'),'no-referrer');
  const policy=page.headers.get('content-security-policy');
  assert.ok(policy.endsWith("; connect-src 'self' http://127.0.0.1:*/connect/"));
  for (const path of ['/app','/demo','/docs']) {
    const response=await fetch(base+path);
    assert.doesNotMatch(response.headers.get('content-security-policy'),/127\.0\.0\.1/);
  }
});

test('machine links and installer status are bound to one request and workspace',()=>{
  assert.equal(enrollmentID('#request='+id),id);
  for (const link of ['#request='+id+'&port=1024','#request=../app','#request='+id+'?proof=x','#developers?request='+id])
    assert.equal(enrollmentID(link),'');
  for (const update of [{},{port:1024},{port:65535},{stage:'failed'},{stage:'reported',serverId:id}])
    assert.deepEqual(checkEnrollment({...grant,...update},id,'team'),{...grant,...update});
  for (const bad of [{client:'mcp'},{id:'wrong'},{workspace:'other'},{stage:'reported'},{stage:'unknown'},
    {stage:'reported',serverId:'../'},{port:1023},{port:65536},{port:'1200'},{port:2500.1}])
    assert.throws(()=>checkEnrollment({...grant,...bad},id,'team'));
});

test('loopback proof uses a bounded credential-free POST, never follows redirects or accepts malformed replies',async t=>{
  const {outputFiles}=await build({entryPoints:['src/ui/shared/http.ts'],write:false,bundle:true,format:'esm'});
  const {machineProof,makeRequest}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
  const signal=new AbortController().signal;
  const proof='A'.repeat(43);
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({proof}));
  for (const [request,port] of [[id,80],[id,65536],[id,'5000'],[id,3000.1],[id+'?x',3000]])
    await assert.rejects(machineProof(request,port,signal));
  await assert.rejects(machineProof(id,5000,AbortSignal.abort()));
  assert.equal(mock.mock.callCount(),0);
  assert.equal(await machineProof(id,5000,signal),proof);
  const [url,options]=mock.mock.calls[0].arguments;
  assert.equal(url,'http://127.0.0.1:5000/connect/'+id);
  assert.equal(options.method,'POST');
  assert.deepEqual(options.headers,{'X-Downbad-Connect':'1'});
  assert.equal(options.body,undefined);
  assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.equal(options.cache,'no-store');
  assert.ok(options.signal instanceof AbortSignal);
  await makeRequest(undefined,'team')('/app/api/developers/requests/'+id,'POST',{proof});
  assert.equal(mock.mock.calls[1].arguments[1].redirect,'error');
  for(const bad of [null,{}, {proof:proof+'='},{proof:proof.slice(1)},{proof:'/'.repeat(43)}]){
    mock.mock.mockImplementationOnce(async()=>Response.json(bad));
    await assert.rejects(machineProof(id,5000,signal));
  }
});
