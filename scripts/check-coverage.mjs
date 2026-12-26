// Synthetic approvals. No real code, credential, endpoint or external connection.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {createSite} from '../src/site.mjs';

const site=createServer(createSite('http://127.0.0.1:1',undefined,'')).listen(0,'127.0.0.1');
await once(site,'listening');
const origin='http://127.0.0.1:'+site.address().port;
const browser=await chromium.launch({channel:'chrome'});
const id='11111111-1111-4111-8111-111111111111';
const workspace={name:'Orbit Labs',slug:'orbit',pilot:true};
const target='https://api.example.com/health';
try{
  for(const theme of ['light','graphite'])for(const width of [390,1366]){
    const page=await browser.newPage({viewport:{width,height:940},reducedMotion:'reduce'});
    page.setDefaultTimeout(8500);
    const button=name=>page.getByRole('button',{name,exact:true});
    const connect=()=>page.goto(origin+'/connect#request='+id);
    const issues=[],posts=[];
    let proposed=true, outcome;
    await page.addInitScript(t=>localStorage.setItem('overline.theme',t),theme);
    page.on('pageerror',e=>issues.push(e.name));
    await page.route('**/*',route=>{
      const req=route.request(),url=new URL(req.url());
      if(url.origin!==origin||req.url().includes('example.com')){issues.push('Unexpected destination');return route.abort();}
      const json=data=>route.fulfill({json:data});
      if(url.pathname==='/app/auth/session')return json({user:{name:'Sam'},workspace,workspaces:[workspace]});
      if(url.pathname==='/app/api/developers/requests/'+id){
        if(req.method()==='POST'){posts.push(req.postDataJSON());return json({});}
        return json({id,client:'machine',workspace:workspace.slug,name:'api-mumbai',environment:origin,platform:'linux',
          scopes:['agent:enroll'],expires:Date.now()+300000,monitorTarget:proposed?target:undefined,
          ...(outcome?{stage:'reported',serverId:id,coverage:outcome}:{})});
      }
      if(req.method()!=='GET'){issues.push('Unexpected write');return route.abort();}
      return route.continue();
    });
    async function shot(name){
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+'/'+name+'-'+theme+'-'+width+'.png',animations:'disabled',fullPage:true});
    }
    await connect();
    await button('Connect & monitor').waitFor();
    assert.equal(await button('Connect machine').count(),0);
    await shot('approval');
    await button('Deny').press('Enter');
    await page.getByText('Installation denied.').waitFor();
    assert.deepEqual(posts,[{workspace:'orbit',decision:'deny'}]);
    proposed=false;
    await page.reload();
    await button('Both').press('Enter');
    const field=page.getByLabel('Public URL or host:port');
    await field.fill('http://localhost:3000');
    assert.ok(await button('Connect & monitor').isDisabled());
    await field.fill('api.example.com:443');
    await page.getByLabel('8-character code').fill('F00DAAAA');
    await button('Connect & monitor').press('Enter');
    await page.getByText(/Connecting your machine/).waitFor();
    assert.deepEqual(posts[1],{decision:'approve',workspace:'orbit',monitorTarget:'api.example.com:443',code:'F00DAAAA'});
    proposed=true;
    outcome={state:'linked',created:true,monitorId:id};
    await page.reload();
    await page.getByText(/Waiting for the first uptime/).waitFor();
    outcome={...outcome,checkedAt:Date.now(),status:'down'};
    await page.getByText(/Last check · down/).waitFor();
    await shot('result');
    outcome={state:'failed',error:'Monitor changed.'};
    await page.reload();
    await page.getByText(/Uptime setup needs attention/).waitFor();
    assert.equal(posts.length,2);
    await page.goto(origin+'/demo#infrastructure');
    await button('Add uptime coverage').click();
    await field.fill(target);
    await button('Add & link').click();
    await page.getByText('Uptime monitor created and linked.').waitFor();
    await shot('existing');
    assert.deepEqual(issues,[]);
    await page.close();
    console.log('PASS',width,theme);
  }
}finally{await browser.close();site.closeAllConnections();site.close();}
