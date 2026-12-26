import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { createSite } from '../src/site.mjs';
import { statusHtml } from '../dist/render.mjs';

async function listen(t, handler) {
  const server = createServer(handler).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.closeAllConnections(); server.close(); });
  return 'http://127.0.0.1:' + server.address().port;
}

test('public UI and demo work without an API or secrets', async t => {
  const base = await listen(t, createSite('http://localhost:1'));
  const home = await fetch(base, {headers:{accept:'text/html'}});
  assert.match(home.headers.get('vary'), /Accept/);
  const html = await home.text();
  assert.ok(html.includes('Live gateway monitor'));
  assert.ok(html.includes('/demo?outage=1'));
  assert.doesNotMatch(html, /orbit-labs|Last 60 checks/);
  assert.match(html, /<title>down bad · Uptime monitoring/);
  for (const text of ['Try live demo','Simulate outage','/docs#mcp']) assert.ok(html.includes(text));
  assert.match(await (await fetch(base + '/app')).text(), /data-page="workspace"/);
  const docs = await (await fetch(base + '/docs')).text();
  for (const id of ['api','mcp']) assert.ok(docs.includes('id="' + id + '"'));
  const demo = await fetch(base + '/demo');
  assert.match(demo.headers.get('content-security-policy'), /connect-src 'none'/);
  assert.match(await demo.text(), /<body\b[^>]*data-demo="">/);
  assert.equal(demo.headers.get('set-cookie'), null);
  const css = await (await fetch(base + '/assets/theme.css')).text();
  const fontName = css.match(/geist-mono-[A-Z0-9]+\.woff2/)[0];
  const font = await fetch(base + '/assets/' + fontName);
  assert.equal(Buffer.from(await font.arrayBuffer()).subarray(0, 4).toString(), 'wOF2');
  const main = await (await fetch(base + '/assets/main.js')).text();
  const lazy = main.match(/\.\/chunks\/[^"']+\.js/)[0];
  assert.equal((await fetch(base + '/assets/' + lazy.slice(2))).status, 200);
  for (const path of ['/assets/main.js', '/assets/app.css', '/assets/theme.css', '/assets/status-history.js', '/assets/down-bad.svg', '/overline.svg'])
    assert.equal((await fetch(base + path)).status, 200, path);
  for (const path of ['/.env','/src/site.mjs','/internal/tick','/app/admin.html','/dist/render.mjs','/assets/../src/ui/main.tsx'])
    assert.equal((await fetch(base + path)).status, 404, path);
});

const page = {title:'Public',theme:'graphite',updatedAt:new Date().toISOString(),
  components:[{id:'one',name:'Dashboard',source:'manual',state:'maintenance'}],
  incidents:[{state:'monitoring',componentId:'one',title:'<script>',updates:[]}]};

test('public renderer escapes titles and displays history only for monitored services', () => {
  const manual = statusHtml(page,'pilot');
  assert.match(manual,/Affected component · Dashboard/);
  assert.match(manual,/Maintenance in progress/);
  assert.match(manual,/&lt;script&gt;/);
  assert.doesNotMatch(manual,/data-info=/);
  const day = Math.floor(Date.now()/86400000);
  const chart = statusHtml({...page,theme:'light',components:[{name:'API',state:'down',daily:{[day]:98},uptime:98}]},'pilot');
  assert.match(chart,/aria-valuemax="90"/);
  assert.match(chart,/role="slider"/);
  assert.match(chart,/UTC, Uptime [0-9.]+%/);
  assert.match(chart,/viewBox="0 0 720 50"/);
  assert.equal(chart.match(/class="block-lit"/g).length, 1);
  assert.match(chart,/data-tone="degraded"/);
  const mixed = statusHtml({...page,components:[{name:'API',state:'down',daily:{[day-2]:100,[day-1]:90,[day]:0}}]},'pilot');
  assert.match(mixed,/data-tone="healthy".*data-tone="degraded".*class="is-latest" data-tone="down"/s);
  assert.match(chart,/Service disruption/);
  assert.match(chart,/data-theme="light"/);
});

test('status prioritizes open notices and links to collapsed resolved timelines', () => {
  const early = {time: 1000, state: 'investigating', message: 'First message'};
  const later = {time: 2000, state: 'identified', message: 'Latest message'};
  const html = statusHtml({...page, incidents: [
    {id:'old', title:'Earlier outage', state:'resolved', updates:[early]},
    {id:'current', title:'Current outage', state:'identified', impact:'major', updates:[early, later]}
  ]},'pilot').replaceAll('<!-- -->','');
  assert.match(html, /Service disruption/);
  assert.match(html, /1 active incident/);
  assert.match(html, /href="#incident-current"/);
  assert.match(html, /Active incidents.*Latest message.*First message.*Services.*Incident history.*id="incident-old".*<details>/s);
  assert.equal(html.slice(html.indexOf('<main')).split('Current outage').length, 2);
});

test('paused checks prevent an all-clear and empty pages stay neutral', () => {
  const render = components => statusHtml({...page, incidents:[], components},'pilot');
  assert.match(render([]), /Service status unavailable/);
  assert.match(render([{name:'A',state:'operational'},{name:'B',state:'paused'}]), /Some checks are paused/);
  assert.match(render([{name:'A',state:'operational'}]), /All services operational/);
});

test('same-origin gateway preserves auth and API boundaries', async t => {
  assert.throws(()=>createSite('https://user:secret@example.org'));
  const upstream = await listen(t, async (req,res) => {
    if (req.url === '/admin') {
      if (req.headers.cookie === 'overline-session=ok') return res.writeHead(204).end();
      return res.writeHead(302,{location:'/app?admin-login'}).end();
    }
    if (req.url === '/status/pilot') return res.end(JSON.stringify(page));
    if (req.url === '/status/pilot/data') return res.end('{"public":true}');
    const chunks = [];
    for await (const data of req) chunks.push(data);
    res.setHeader('set-cookie',['overline-session=ok; HttpOnly','overline-challenge=; Max-Age=0']);
    res.end(JSON.stringify([req.headers.origin, req.headers.cookie, Buffer.concat(chunks).toString()]));
  });
  const base = await listen(t,createSite(upstream));
  const out = await fetch(base+'/admin',{redirect:'manual'});
  assert.equal(out.status,302);
  assert.equal(out.headers.get('location'),'/app?admin-login');
  const auth = await fetch(base+'/app/auth/login/verify',{method:'POST',headers:{origin:base,cookie:'other=private; overline-challenge=test'},body:'test'});
  assert.deepEqual(await auth.json(),[base,'overline-challenge=test','test']);
  assert.equal(auth.headers.getSetCookie().length,2);
  const inside = await fetch(base+'/admin',{headers:{cookie:'overline-session=ok'}});
  assert.match(await inside.text(), /God Mode/);
  assert.match(await (await fetch(base+'/status/pilot')).text(), /data-theme="graphite"/);
  assert.deepEqual(await (await fetch(base+'/status/pilot/data')).json(),{public:true});
});

test('unconfigured previews serve the demo and block API and admin access', async t => {
  const previous = process.env.VERCEL_ENV;
  t.after(() => {
    if (previous === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = previous;
  });
  process.env.VERCEL_ENV = 'preview';
  const base = await listen(t, createSite(''));
  assert.equal((await fetch(base + '/demo')).status, 200);
  for (const path of ['/admin', '/app/api/monitors', '/health']) {
    assert.equal((await fetch(base + path)).status, 503);
  }
});

test('hosted login uses the configured passkey origin and leaves the demo independent', async t => {
  const upstream = await listen(t, (_, res) => res.writeHead(302, {location:'/app?admin-login'}).end());
  const origin = 'https://pilot.example.org';
  const base = await listen(t, createSite(upstream, undefined, origin));
  const admin = await fetch(base + '/admin', {redirect:'manual'});
  assert.equal(admin.status, 302);
  assert.equal(admin.headers.get('location'), origin + '/app?admin-login');
  const app = await fetch(base + '/app?login');
  assert.ok((await app.text()).includes('data-app-origin="' + origin + '"'));
  assert.doesNotMatch(await (await fetch(base + '/demo')).text(), /data-app-origin/);
  assert.throws(() => createSite(upstream, undefined, 'https://other.example.org/app'));
});

test('radar pages render without credentials and read through the public gateway', async t => {
  const api = await listen(t, (req, res) => {
    assert.equal(req.url, '/v1/radar');
    assert.equal(req.headers.authorization, undefined);
    res.setHeader('Content-Type','application/json');
    res.end('{"items":[]}');
  });
  const site = await listen(t, createSite(api));
  for (const path of ['/radar','/radar/github']) {
    const html = await (await fetch(site + path)).text();
    assert.ok(html.includes('data-radar="' + path + '"'));
    assert.ok(html.includes('down bad radar'));
    assert.doesNotMatch(html, /Down Bad|Overline/);
  }
  assert.equal((await fetch(site + '/radar/github/private')).status, 404);
  assert.deepEqual(await (await fetch(site + '/v1/radar')).json(), {items:[]});
});

test('abandoning a radar poll cancels the pending upstream request', {timeout:5000}, async t => {
  const started = Promise.withResolvers();
  const stopped = Promise.withResolvers();
  const upstream = await listen(t, (req,res) => {
    if (req.url === '/health') return res.end('ok');
    res.on('close', () => stopped.resolve());
    res.write('{"items":');
    started.resolve();
  });
  const site = await listen(t, createSite(upstream));
  const controller = new AbortController();
  const pending = fetch(site+'/v1/radar', {signal:controller.signal});
  await started.promise;
  controller.abort();
  await assert.rejects(pending, {name:'AbortError'});
  await stopped.promise;
  assert.equal(await (await fetch(site+'/health')).text(), 'ok');
});

test('abandoned workspace reads release the upstream body even when headers arrive late', {timeout:5000}, async t => {
  const started = Promise.withResolvers();
  const gone = Promise.withResolvers();
  const stopped = Promise.withResolvers();
  const upstream = await listen(t, async (req,res) => {
    if (req.url === '/health') return res.end('ok');
    started.resolve();
    await gone.promise;
    res.once('close', () => stopped.resolve());
    res.write('{"items":');
  });
  const app = createSite(upstream);
  const site = await listen(t, (req,res) => {
    res.once('close', () => gone.resolve());
    app(req,res);
  });
  const controller = new AbortController();
  const pending = fetch(site+'/app/api/monitors', {signal:controller.signal});
  await started.promise;
  controller.abort();
  await assert.rejects(pending, {name:'AbortError'});
  await stopped.promise;
  assert.equal(await (await fetch(site+'/health')).text(), 'ok');
});

test('public status keeps the 90-day default, supports shorter ranges and escapes hydration content', () => {
  const html=statusHtml({...page,title:'<script>sample</script>',components:[
    {id:'one',name:'API',state:'operational',windows:[{days:90,until:1800000000000,total:4,passing:3,buckets:[{slot:89,total:4,passing:3,degraded:false}]}]}
  ]},'pilot');
  assert.match(html,/aria-pressed="true">90d/);
  for (const range of ['24h','7d','30d']) assert.ok(html.includes('>'+range+'</button>'));
  assert.match(html,/75.00%/);
  assert.doesNotMatch(html,/<script>sample/);
  assert.match(html,/type="module" src="\/assets\/status-history.js"/);
});

test('dashboard, REST and MCP preserve optional workspace scope and legacy requests omit the hint', async t => {
  const upstream = await listen(t, (req,res) => {
    res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify({slug:req.headers['x-downbad-workspace'] || null}));
  });
  const base = await listen(t, createSite(upstream));
  const headers = {'X-Downbad-Workspace':'alpha'};
  for (const path of ['/app/api/monitors','/app/api/servers/one/updates','/app/api/developers','/v1/monitors','/mcp']) {
    assert.deepEqual(await (await fetch(base+path,{headers,method:'POST'})).json(),{slug:'alpha'});
    assert.deepEqual(await (await fetch(base+path)).json(),{slug:null});
  }
  for (const path of ['/app/auth/session','/health']) {
    assert.deepEqual(await (await fetch(base+path,{headers})).json(),{slug:null});
  }
});

test('installer availability is HEAD-only, anonymous and restricted to two fixed paths',async t=>{
  const seen=[];
  const upstream=await listen(t,(req,res)=>{
    seen.push([req.method,req.url,req.headers.authorization,req.headers.cookie]);
    res.writeHead(req.url.endsWith('sh')?200:503,{'Set-Cookie':'bad=1'}).end();
  });
  const base=await listen(t,createSite(upstream));
  for(const [path,status] of [['install.sh',200],['install.ps1',503],['install.sh?x',404],['other',404]]){
    const response=await fetch(base+'/cli/'+path,{method:'HEAD',headers:{cookie:'overline-session=private',authorization:'Bearer secret'}});
    assert.equal(response.status,status);
    assert.equal(response.headers.get('set-cookie'),null);
  }
  assert.equal((await fetch(base+'/cli/install.sh')).status,404);
  assert.deepEqual(seen,['/cli/install.sh','/cli/install.ps1'].map(url=>['HEAD',url,undefined,undefined]));
});

test('the CLI guide and Markdown use the dashboard installation and verification examples',async t=>{
  const {cliCommands}=await import('../src/ui/shared/cli.ts');
  const base=await listen(t,createSite('http://localhost:1'));
  for(const path of ['/docs/cli.md','/docs.md','/llms-full.txt']){
    const doc=await (await fetch(base+path)).text();
    for(const command of Object.values(cliCommands)) assert.ok(doc.includes(command),path+' lacks '+command);
    assert.ok(doc.includes('downbad login --write'));
  }
});

test('bearer routes drop ambient cookies and preserve the API correlation ID', async t => {
  const upstream=await listen(t,(req,res)=>{
    assert.equal(req.headers.cookie,undefined);
    assert.equal(req.headers.authorization,'Bearer test');
    res.writeHead(200,{'X-Downbad-Correlation':'sample-id'}).end();
  });
  const base=await listen(t,createSite(upstream));
  for(const path of ['/mcp','/v1/monitors','/v1/agent/updates']){
    const response=await fetch(base+path,{headers:{cookie:'overline-session=private',authorization:'Bearer test'}});
    assert.equal(response.headers.get('x-downbad-correlation'),'sample-id');
  }
});

test('only the running agent report forwards its build identifier', async t => {
  const build=JSON.stringify({kind:'windows',version:'v1.4.0'});
  const upstream=await listen(t,(req,res)=>{
    assert.equal(req.headers.cookie,undefined);
    res.end(req.headers['downbad-agent'] ?? '');
  });
  const base=await listen(t,createSite(upstream));
  assert.equal(await (await fetch(base+'/v1/agent/report',{headers:{'Downbad-Agent':build}})).text(),'');
  assert.equal(await (await fetch(base+'/v1/agent/report',{method:'POST'})).text(),'');
  for (const path of ['/v1/agent/report','/v1/agent/updates','/v1/agent/claim','/app/api/servers/one/updates']) {
    const response=await fetch(base+path,{method:'POST',headers:{'Downbad-Agent':build}});
    assert.equal(await response.text(),path==='/v1/agent/report'?build:'');
  }
});

test('machine guides disclose scheduled work and retire the updater before the reporter', async t=>{
  const base=await listen(t,createSite('http://localhost:1'));
  const guide=await (await fetch(base+'/get-started.md')).text();
  for (const note of ['DOWNBAD_AUTO_UPDATE=0','SYSTEM','Local Service','signed stable updates']) assert.ok(guide.includes(note),note);
  for(const path of ['/docs.md','/llms-full.txt']){
    const doc=await (await fetch(base+path)).text();
    const disable=doc.indexOf('"$HOME/.overline/updates/updater" updates disable');
    assert.ok(disable>=0 && disable<doc.indexOf('docker rm overline-agent'),path);
    for(const note of ['/opt/downbad-agent/updates/updater updates disable linux','0755','OpenSSL 3','Scheduled checks continue','DOWNBAD_AUTO_UPDATE=0']) {
      assert.ok(doc.includes(note),path+' lacks '+note);
    }
  }
});
