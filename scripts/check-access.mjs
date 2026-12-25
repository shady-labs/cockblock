// Optional browser rehearsal. Use a disposable checkout with Playwright and Chrome.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {createSite} from '../src/site.mjs';

const token = 'dbk_' + 'x'.repeat(43);
const alpha = {slug:'alpha',name:'Alpha'};
const beta = {slug:'beta',name:'Beta'};
const visit = '/admin/workspace/synthetic';
const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
async function listen(handler) {
  const server = createServer(handler).listen(0,'127.0.0.1');
  await once(server,'listening');
  return {origin:'http://127.0.0.1:'+server.address().port,close(){server.closeAllConnections();server.close();}};
}
let workspace, revoked, denied;
const upstream = await listen(async (req,res)=>{
  const path = req.url.split('?')[0];
  const json = (data,status=200) => {
    res.writeHead(status, {'Content-Type':'application/json'});
    res.end(JSON.stringify(data));
  };
  if (!path.startsWith('/app/api/')) assert.equal(req.headers['x-downbad-workspace'],undefined);
  if (path === '/app/auth/session' || path === visit+'/context') {
    return json({user:{name:'Tester'}, workspace,workspaces:[alpha,beta]});
  }
  if (path === '/app/auth/workspace/select') {
    await pause(400);
    workspace=beta;
    return json({slug:beta.slug});
  }
  if (path === '/admin' || path === visit) return json({});
  if (path === '/admin/manage') {await pause(400);return json({});}
  if (path === '/admin/overview') return json({handle:'Tester', users:[], workspaces:[], monitors:[], servers:[], audit:[],settings:{},now:0,until:60000});
  if (path.startsWith('/app/api/') && (denied || req.headers['x-downbad-workspace']!==workspace.slug)) return json({},403);
  if (path.endsWith('/monitors') && path!=='/v1/monitors') {
    const name=workspace.name;
    if (name===alpha.name) await pause(750);
    return json({items:[{id:'1',name:name+' monitor',type:'http',status:'operational',intervalSeconds:60}]});
  }
  if (path==='/app/api/developers') return json({audit:[],deployments:[],keys:[{
    id:'sample',name:'Sample key',created:1,expires:Date.now()+60000,revoked:revoked?Date.now():null,scopes:['monitors:read']
  }]});
  if (path==='/app/api/developers/sample' && req.method==='DELETE') {revoked=true;return json({});}
  if (path==='/v1/monitors') {
    if (revoked || req.headers.authorization!=='Bearer '+token) return json({},401);
    await pause(900); return json({items:['late result']});
  }
  json({},404);
});
const site=await listen(createSite(upstream.origin, undefined, ''));
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
  for (const theme of ['light','graphite']) {
    for (const width of [390,1280]) {
      workspace=alpha; revoked=false; denied=false;
      const ctx=await browser.newContext({viewport:{width,height:850}});
      await ctx.addInitScript(t=>localStorage.setItem('overline.theme',t),theme);
      const page=await ctx.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.setDefaultTimeout(5000);
      const logs=[];
      ctx.on('console',message=>logs.push(message.text()));
      const urls=[];
      ctx.on('request',r=>urls.push(r.url()));
      const alphaRead=page.waitForRequest(r=>r.url().startsWith(site.origin+'/app/api/monitors?'));
      await page.goto(site.origin+'/app');
      await alphaRead;
      const picker=page.getByRole('combobox',{name:'Workspace'});
      await picker.press('Enter');
      await picker.press('End');
      await picker.press('Enter');
      await page.getByText('Updating access…').waitFor({state:'attached'});
      assert.equal(await page.locator('#dashboard').count(),0);
      await page.getByText('Beta monitor').waitFor();
      await pause(800);
      assert.equal(await page.getByText('Alpha monitor').count(),0);
      assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
      await page.goto(site.origin+'/app#developers?api');
      await page.getByText('Sample key',{exact:true}).waitFor();
      await page.getByRole('button',{name:'API & CLI'}).click();
      await page.getByRole('button',{name:'API explorer'}).click();
      const submit=page.getByRole('button',{name:'Send request'});
      const key=page.locator('[name=token]');
      const other=await ctx.newPage();
      await other.goto(site.origin+'/app#developers?api');
      await other.getByRole('button',{name:'Revoke',exact:true}).click();
      await key.fill(token);
      const sent=page.waitForRequest(r=>r.url().endsWith('/v1/monitors'));
      await submit.press('Enter');
      await sent;
      await other.getByRole('button',{name:'Revoke key'}).click();
      await page.bringToFront();
      await page.getByText(/Developer access changed/).waitFor();
      await pause(950);
      assert.equal(await page.locator('.dev-response').count(),0);
      await key.fill(token);
      await submit.press('Enter');
      await page.getByText(/expired, invalid or revoked/).waitFor();
      assert.equal(await key.inputValue(),'');
      assert.ok(!urls.join('').includes(token));
      assert.ok(!(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,document.cookie,document.body.innerText]))).includes(token));
      await other.close();
      denied=true;
      await page.goto(site.origin+'/app#monitors');
      await page.getByText(/Your access changed/).waitFor();
      assert.equal(await page.locator('#dashboard').count(),0);
      const reopen=page.getByRole('link',{name:'Reopen dashboard'});
      await reopen.focus();
      assert.ok(await reopen.evaluate(e=>e===document.activeElement));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if (process.env.SCREEN_DIR) await page.screenshot({path:process.env.SCREEN_DIR+'/'+theme+'-'+width+'.png'});
      denied=false;workspace=alpha;
      const visitRead=page.waitForRequest(r=>r.url().startsWith(site.origin+visit+'/api/monitors?'));
      await page.goto(site.origin+visit);
      await visitRead;
      await page.getByRole('button',{name:'Exit workspace'}).press('Enter');
      await page.getByText('Updating access…').waitFor({state:'attached'});
      assert.equal(await page.locator('#dashboard').count(),0);
      await page.waitForURL(site.origin+'/admin');
      await pause(800);
      assert.equal(await page.getByText('Alpha monitor').count(),0);
      assert.ok(!logs.join('').includes(token));
      assert.deepEqual(errors,[]);
      await ctx.close();
      console.log(theme,width,'passed');
    }
  }
} finally {
  await browser.close();
  site.close(); upstream.close();
}
