// Synthetic, same-origin browser test. Requires a production build, Playwright and Chrome.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {createSite} from '../src/site.mjs';

const id='00000000-0000-4000-8000-000000000001';
const serverId='00000000-0000-4000-8000-000000000002';
const workspace={name:'Orbit Labs',slug:'orbit',pilot:true};
const browser=await chromium.launch({channel:'chrome'});
const site=createServer(createSite('http://127.0.0.1:1',undefined,'')).listen(0,'127.0.0.1');
await once(site,'listening');
const origin='http://127.0.0.1:'+site.address().port;
try {
  for (const theme of ['light','graphite']) for(const width of [390,1366]){
    const page=await browser.newPage({viewport:{width,height:850}});
    page.setDefaultTimeout(5000);
    await page.addInitScript(t=>localStorage.setItem('overline.theme',t),theme);
    const errors=[],posts=[];
    let stage,expired=false,cleared=false,serverState='expired';
    page.on('pageerror',err=>errors.push(err.name));
    await page.route('**/*',async route=>{
      const req=route.request();
      const url=new URL(req.url());
      if(url.origin!==origin)return route.abort();
      const path=url.pathname;
      if(req.method()==='POST')posts.push(path);
      const json=data=>route.fulfill({json:data});
      if(path==='/app/auth/session')return json({user:{name:'Sam'},workspace,workspaces:[workspace]});
      if(path==='/app/api/workspace')return json({monitorLimit:3,serverLimit:2,hookLimit:3});
      if(path==='/app/api/monitors')return json({items:[]});
      if(path==='/app/api/developers/activity')return json({events:[],plans:[]});
      if(path==='/app/api/developers')return json({keys:[],deployments:[],audit:[]});
      if(path==='/app/api/servers')return json({items:cleared?[]:[{
        id:serverId,name:'sam-pc',state:'pending',history:[],enrollmentState:serverState,
      }]});
      if(path==='/app/api/servers/'+serverId+'/recover'){
        assert.deepEqual(req.postDataJSON(),{expectedName:'sam-pc'});
        cleared=true;
        return route.fulfill({status:204});
      }
      if(path==='/app/api/developers/requests/'+id){
        if(req.method()==='POST')return json({});
        return json({id,client:'machine',name:'sam-pc',environment:origin,workspace:workspace.slug,platform:'windows',
          port:11223,scopes:['agent:enroll'],expires:Date.now()+(expired?-1000:60000),stage,
          ...(stage==='reported'?{serverId}:{})});
      }
      return route.continue();
    });
    const button=name=>page.getByRole('button',{name,exact:true});
    const see=text=>page.getByText(text).first().waitFor();
    const app=()=>page.goto(origin+'/app');
    const connect=()=>page.goto(origin+'/connect#request='+id);
    const fit=async name=>{
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name);
      if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+'/'+name+'-'+theme+'-'+width+'.png'});
    };
    await app();
    await see('Workspace limits');
    await fit('welcome');
    await button('Add website').press('Enter');
    await button('Create monitor').waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:/Connect a machine/}).press('Enter');
    await button('Set up with AI').press('Enter');
    await see('No MCP connection');
    await fit('machine-choice');
    await button('Install manually').press('Enter');
    await see('Operating system');
    await page.keyboard.press('Escape');
    await page.getByText(/Review restart/).click();
    assert.equal(posts.length,0);
    await button('Clear expired setup').press('Enter');
    await page.waitForFunction(()=>!document.body.innerText.includes('Review restart'));
    assert.deepEqual(posts,['/app/api/servers/'+serverId+'/recover']);
    cleared=false;
    serverState='claimed';
    await app();
    await button('Skip for now').press('Enter');
    await see('No monitors yet');
    await page.keyboard.press('Control+k');
    const search=page.getByLabel('Find a section');
    await search.fill('zzzz');
    await button('Clear search').click();
    for (const [alias,label] of [['URL','New monitor'],['VPS','Add server'],['webhook','New alert'],['incident','Post incident']]){
      await search.fill(alias);
      await page.getByRole('link',{name:label,exact:true}).waitFor();
    }
    await page.keyboard.press('Escape');
    await connect();
    await button('Connect machine').click();
    await see('Couldn’t reach the local installer');
    await fit('blocked');
    await button('Deny').click();
    await see('Installation denied');
    expired=true;
    await page.reload();
    await see('Setup expired');
    expired=false;
    stage='failed';
    await page.reload();
    await page.getByRole('link',{name:/View existing server/}).click();
    await see('Registration confirmed');
    assert.equal(page.url(),origin+'/app#infrastructure?server='+serverId);
    assert.equal(await button('Clear expired setup').count(),0);
    stage='reported';
    await connect();
    await see('Your machine is monitored');
    await fit('connected');
    await page.getByRole('link',{name:'Skip',exact:true}).click();
    await see('Registration confirmed');
    assert.equal(posts.length,2);
    assert.equal(posts.filter(p=>p.startsWith('/app/api/developers/requests/')).length,1);
    await page.goto(origin+'/app#developers?mcp');
    await see('Connect an assistant');
    await fit('integrations');
    await button('Show Codex setup').press('Enter');
    await see('Verify in Codex');
    await button('API & CLI').click();
    await fit('automation');
    await button('API keys').click();
    await button('Create API key').waitFor();
    assert.deepEqual(errors,[]);
    await page.close();
    console.log('Onboarding',theme,width,'passed');
  }
} finally {
  await browser.close();
  site.closeAllConnections();
  site.close();
}
