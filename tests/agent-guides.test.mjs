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
  assert.ok(full.includes(start));
  const windows = start.split('## Monitor this PC on Windows')[1].split('## Monitor a project')[0];
  assert.match(start, /wait for explicit permission/);
  assert.match(windows, /app#infrastructure/);
  assert.match(windows, /PowerShell as Administrator/);
  assert.match(windows, /Never read the command/);
  assert.match(windows, /Get-Service DownBadAgent.*first report/);
  assert.match(windows, /last confirmed step/);
  assert.doesNotMatch(windows, /downbad (login|apply)/);
  assert.match(await (await fetch(base+'/', {headers:{accept:'text/html'}})).text(), /Monitor this PC/);
  for (const id of ['account','monitors','servers','private','alerts','status','mcp','cli','config','skills','deployments','api']) {
    const path = '/docs/'+id+'.md';
    assert.ok(index.includes(path));
    const guide = await get(path);
    assert.ok(guide.startsWith('## '));
    assert.ok(full.includes(guide.trim()));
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
