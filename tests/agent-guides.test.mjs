import release from '../src/ui/shared/agent-release.json' with {type:'json'};
import {machinePrompt} from '../src/ui/shared/machine.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {createSite} from '../src/site.mjs';

async function serve(t, handler) {
  const server = createServer(handler).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(() => {server.closeAllConnections();server.close();});
  return 'http://127.0.0.1:'+server.address().port;
}

test('agent index points to live guides derived from documentation', async t => {
  const base = await serve(t,createSite('http://localhost:1'));
  const get = async path => {
    const response = await fetch(base+path);
    assert.equal(response.status,200,path);
    return response.text();
  };
  const index = await get('/llms.txt');
  const full = await get('/llms-full.txt');
  const start = await get('/get-started.md');
  const checkConsent = text => {
    for (const phrase of ['native question tool','Approve and Decline','Only if no interactive tool','ask in chat','decline, dismissal, timeout','Never retry','user-only browser approval','authorized reads','alert delivery','public status']) {
      assert.ok(text.includes(phrase),phrase);
    }
  };
  for (const text of [index,full,start,await get('/docs.md')]) checkConsent(text);
  assert.equal(full.split('native question tool when available').length,2);
  assert.ok(full.includes(start));
  const routing=start.split('## Install on the confirmed host')[0];
  for(const text of ['Ask only for missing details','Do not inspect the local computer first','AWS','Session Manager','Never substitute','both','No agent is needed','Never ask for cloud credentials']) assert.ok(routing.includes(text),text);
  assert.ok(!machinePrompt.includes('this machine'));
  for(const text of ['Create a free account','same pending request','Connect & monitor','Add uptime coverage','Add & link','Link monitor','Linked servers','first accepted report','pending items']) assert.ok(start.includes(text),text);
  const machine = start.split('## Install on the confirmed host')[1].split('## Monitor a project')[0];
  assert.doesNotMatch(machine,/enroll[.](ps1|sh)|-ExecutionPolicy/i);
  assert.match(machine,/EXE directly as Administrator/);
  assert.match(machine,/single argument enroll/);
  for(const os of ['windows','linux','darwin']) for(const arch of ['amd64','arm64']){
    const name='downbad-agent-'+os+'-'+arch+(os==='windows'?'.exe':'');
    assert.ok(machine.includes(release.base+'/'+name+') SHA-256 '+release.hashes[os][arch]));
  }
  assert.match(machine,/Before downloading.*Approve installation and Decline/);
  assert.match(machine,/grants no assistant access/);
  assert.match(machine,/Never read the code into chat/);
  for(const text of ['default browser once','headless host','Connect machine on https://overline-pilot.vercel.app/connect','Use a code','C to copy','Never control the approval page','Skip optional MCP','Only the user selects']) assert.ok(machine.includes(text),text);
  assert.match(machine,/Windows/);
  assert.match(machine,/macOS/);
  assert.match(machine,/Linux needs local Docker/);
  assert.match(machine,/first report/);
  assert.doesNotMatch(machine,/downbad (login|apply)/);
  assert.ok(machinePrompt.length < 85);
  assert.ok((await (await fetch(base+'/', {headers:{accept:'text/html'}})).text()).includes(machinePrompt));
  for (const id of ['account','monitors','servers','private','alerts','status','mcp','cli','config','skills','deployments','api']) {
    const path = '/docs/'+id+'.md';
    assert.ok(index.includes(path));
    const guide = await get(path);
    assert.ok(guide.startsWith('## '));
    checkConsent(guide);
    const [, heading, policy, body] = guide.match(/^(## [^\n]+)\n\n([\s\S]+?)\n\n(Apply this to [^\n]+)\n\n/) ?? [];
    assert.ok(heading && policy && body);
    assert.ok(full.includes(guide.replace(policy+'\n\n'+body+'\n\n','').trim()));
  }
  assert.match(full,/bearer_token_env_var/);
  assert.doesNotMatch(full,/MCP support is planned|no hosted MCP|dbk_[\w-]{43}/);
});

test('MCP gateway forwards protocol negotiation and omits session cookies', async t => {
  const api = await serve(t,(req,res) => {
    res.end(JSON.stringify({path:req.url,cookie:req.headers.cookie,version:req.headers['mcp-protocol-version'],auth:req.headers.authorization}));
  });
  const base = await serve(t,createSite(api));
  const headers = {cookie:'overline-session=fake','MCP-Protocol-Version':'2025-06-18',authorization:'Bearer fixture'};
  const reply = await fetch(base+'/mcp',{method:'POST',headers,body:'{}'});
  assert.deepEqual(await reply.json(),{path:'/mcp',version:'2025-06-18',auth:'Bearer fixture'});
  assert.equal((await (await fetch(base+'/openapi.json')).json()).path,'/openapi.json');
  assert.equal((await fetch(base+'/mcp/private')).status,404);
});
