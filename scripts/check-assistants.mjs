// Synthetic loopback rehearsal. Run with a production build, Playwright and Chrome.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {createSite} from '../src/site.mjs';
import {cliCommands} from '../src/ui/shared/cli.ts';

async function listen(handler) {
  const server=createServer(handler).listen(0,'127.0.0.1');
  await once(server,'listening');
  return {origin:'http://127.0.0.1:'+server.address().port,close(){server.closeAllConnections();server.close();}};
}
const id='00000000-0000-4000-8000-000000000001';
const code='1234ABCD';
const plan={id,digest:'reviewed',state:'pending',action:'status.theme',target:'status-page',
  before:'light',after:'graphite',visibility:'Public page appearance only',expires:Date.now()+300000};
const alpha={name:'Alpha',slug:'alpha'},beta={name:'Beta',slug:'beta'};
let extra=[], unavailable=false;
let workspace,expired,decision,revoked,state,posts,enabled,stale,available;
const upstream=await listen(async(req,res)=>{
  const path=req.url.split('?')[0];
  function json(data,status=200){
    res.writeHead(status,{'Content-Type':'application/json'});
    res.end(JSON.stringify(data));
  }
  if (req.method==='HEAD' && path.startsWith('/cli/install.')) return json({},available?200:503);
  if(path==='/app/auth/session') return json({user:{name:'Test'},workspace,workspaces:[alpha,beta]});
  if(path==='/app/auth/workspace/select'){workspace=beta;return json({});}
  if(req.headers['x-downbad-workspace']!==workspace.slug) return json({},403);
  let raw='';
  for await(const chunk of req) raw+=chunk;
  const body=raw?JSON.parse(raw):{};
  if(path==='/app/api/developers') return json({audit:[],deployments:[],keys:decision==='approve'?[{
    id,client:'mcp',name:'Local MCP',scopes:['monitors:read'],expires:Date.now()+60000,revoked
  }]:[]});
  if(path==='/app/api/developers/'+id && req.method==='DELETE'){revoked=Date.now();return json({});}
  if(path==='/app/api/developers/requests/'+id){
    if(expired) return json({},410);
    if(req.method==='GET') return json({id,client:'mcp',environment:'test',workspace:workspace.slug,
      scopes:['monitors:read','incidents:read','servers:read','alerts:read','status:read','deployments:read','changes:propose'],expires:Date.now()+60000,grantMinutes:60});
    assert.equal(body.workspace,workspace.slug);
    if(body.decision==='approve' && body.code!==code) return json({},400);
    decision=body.decision;
    return json({state:decision});
  }
  if(path==='/app/api/developers/activity' && unavailable) return json({},503);
  if(path==='/app/api/developers/activity') return json({writesEnabled:enabled,plans:workspace===alpha?[]:[{...plan,state},...extra],
    events:['success','denied','failed'].map((outcome,i)=>({id:String(i),tool:'propose_change',client:'mcp',actor:'Test',
      outcome,decision:i===1?'deny':'allow',created:Date.now(),planId:i===0?id:null,arguments:'private-test-marker'}))});
  if(path==='/app/api/developers/plans/'+id && req.method==='POST'){
    posts++;
    assert.equal(body.workspace,workspace.slug);
    assert.equal(body.digest,plan.digest);
    await new Promise(resolve=>setTimeout(resolve,150));
    state=stale?'stale':body.decision==='approve'?'applied':'cancelled';
    return json({state},stale?409:200);
  }
  json({},404);
});
const site=await listen(createSite(upstream.origin,undefined,''));
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
  for(const theme of ['light','graphite']) for(const width of [320,1280]){
    workspace=alpha; expired=false; decision=''; revoked=null; posts=0; state='pending'; enabled=false; available=false;
    const context=await browser.newContext({viewport:{width,height:900},permissions:['clipboard-read','clipboard-write']});
    await context.addInitScript(t=>localStorage.setItem('overline.theme',t),theme);
    const page=await context.newPage();
    page.setDefaultTimeout(5000);
    const errors=[],logs=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>logs.push(m.text()));
    page.on('request',r=>logs.push(r.url()));
    const button=name=>page.getByRole('button',{name,exact:true});
    const see=text=>page.getByText(text).first().waitFor();
    const open=()=>page.goto(site.origin+'/app#developers?request='+id);
    async function screen(label){
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+' overflow');
      assert.equal(await page.locator('html').getAttribute('data-theme'),theme);
      if(process.env.SCREEN_DIR) await page.screenshot({path:process.env.SCREEN_DIR+'/'+label+'-'+theme+'-'+width+'.png',fullPage:label!=='proposal',animations:'disabled'});
    }
    await open();
    const badge=page.locator('.approval-link');
    await see('Connect MCP to alpha?');
    assert.equal(await badge.count(),0);
    const picker=page.getByRole('combobox',{name:'Workspace'});
    await picker.press('Enter');await picker.press('End');await picker.press('Enter');
    await see('Connect MCP to beta?');
    await badge.waitFor();
    await see('changes:propose');
    await screen('consent');
    await button('Deny').press('Enter');
    await see('Request denied.');
    assert.equal(decision,'deny');
    expired=true;
    await open();
    await see(/link expired/);
    expired=false;
    await page.reload();
    const input=page.getByLabel(/8-character code/);
    await input.fill('00000000');
    await input.press('Enter');
    await see(/Check your terminal code/);
    assert.equal(await input.inputValue(),'');
    await input.fill(code);
    await button('Approve connection').press('Enter');
    await see('Approved. Return to your terminal');
    assert.equal(decision,'approve');
    await button('Revoke').press('Enter');
    await button('Revoke key').press('Enter');
    await button('Show inactive clients').click();
    await see('Revoked');
    assert.ok(revoked);
    await badge.press('Enter');
    await see('Pending proposals');
    assert.equal(await button('Assistant activity').getAttribute('aria-pressed'),'true');
    assert.equal(posts,0);
    await see('denied');await see('failed');await see('success');
    const review=()=>button('Review plan').first().press('Enter');
    await review();
    const approve=button('Approve and apply');
    assert.ok(await approve.isDisabled());
    await page.keyboard.press('Escape');
    enabled=true;
    for(const action of ['cancel','stale','approve']){
      state='pending'; stale=action==='stale';
      const loaded=page.waitForResponse(r=>r.url().endsWith('/developers/activity'));
      await button('Refresh').press('Enter');await loaded;
      await review();
      await see('Public page appearance only');
      if(action==='cancel') {
        await page.locator('dialog[open]').evaluate(async d=>Promise.all(d.getAnimations().map(a=>a.finished)));
        await screen('proposal');
        await button('Cancel proposal').press('Enter');
        await see('Proposal cancelled.');
      } else {
        await approve.evaluate(e=>{e.click();e.click();});
        await see(stale?/proposal changed/:/Proposal applied/);
      }
      await badge.waitFor({state:'detached'});
      await button('View plan').waitFor();
      await button('View plan').press('Enter');
      assert.equal(await approve.count(),0);
      await page.keyboard.press('Escape');
    }
    assert.equal(posts,3);
    state='pending';
    extra=[{...plan,id:'00000000-0000-4000-8000-000000000002',expires:Date.now()+1300}];
    await button('Refresh').click();
    await page.getByRole('link',{name:'2 pending approvals'}).waitFor();
    await page.getByRole('link',{name:'1 pending approval'}).waitFor();
    extra=[];
    await button('Connections').click();
    await badge.press('Enter');
    await see('Pending proposals');
    await page.waitForFunction(()=>document.activeElement?.id==='pending-approvals');
    await screen('badge');
    const rail=page.locator('aside.rail');
    const fits=async()=>assert.ok(await rail.evaluate(el=>el.scrollWidth<=el.clientWidth),'sidebar overflow');
    const collapse=button('Collapse sidebar');
    if (width===1280) {
      await collapse.press('Enter');
      await fits();
      assert.ok((await rail.boundingBox()).width<90);
      assert.equal(await badge.innerText(),'1');
      await page.getByRole('link',{name:'Infrastructure',exact:true}).waitFor();
      await button('Workspace: Beta').press('Enter');
      await see('Beta · Current');
      await page.keyboard.press('Escape');
      await button('Workspace tools').press('Enter');
      await button('Sign out').waitFor();
      await page.keyboard.press('Escape');
      await button('Quick actions').press('Enter');
      await page.getByLabel('Find a section').waitFor();
      await page.keyboard.press('Escape');
      await screen('compact');
      await page.setViewportSize({width:320,height:850});
      await button('Menu').press('Enter');
      await page.getByText('Infrastructure',{exact:true}).first().waitFor();
      await button('Menu').press('Enter');
      assert.equal(await button('Expand sidebar').count(),0);
      await fits();
      await page.setViewportSize({width,height:900});
      await button('Expand sidebar').press('Enter');
      await fits();
    } else assert.equal(await collapse.count(),0);
    unavailable=true;
    await button('Refresh').click();
    await see('Activity unavailable.');
    await badge.waitFor({state:'detached'});
    unavailable=false;
    await button('Retry').click();
    await badge.waitFor();
    assert.equal(posts,3);
    assert.ok(!(await page.locator('body').innerText()).includes('private-test-marker'));
    await button('API & CLI').press('Enter');
    await button('CLI').press('Enter');
    await see(/Signed installer unavailable/);
    available=true;
    await button('Check again').press('Enter');
    for(const [name,expected] of [['Windows',cliCommands.powershell],['macOS / Linux',cliCommands.shell]]){
      await button(name).press('Enter');
      await page.locator('pre').filter({hasText:expected}).waitFor();
      await button('Copy').first().press('Enter');
      assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),expected);
      await screen(name==='Windows'?'windows':'shell');
    }
    assert.ok(!logs.join('').includes(code));
    assert.ok(!(await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,document.cookie]))).includes(code));
    assert.deepEqual(errors,[]);
    await context.close();
    console.log(theme,width,'passed');
  }
}finally{await browser.close();site.close();upstream.close();}
