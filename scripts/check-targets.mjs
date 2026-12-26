// Synthetic accounts and cloud inventory. Fail on any write or attempted external request.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {createSite} from '../src/site.mjs';
import {providers} from '../src/ui/workspace/cloud.ts';

const workspace={name:'Orbit Labs',slug:'orbit',pilot:true};
const site=createServer(createSite('http://127.0.0.1:1',undefined,'')).listen(0,'127.0.0.1');
await once(site,'listening');
const origin='http://127.0.0.1:'+site.address().port;
const browser=await chromium.launch({channel:'chrome'});
try{
  for(const theme of ['light','graphite']) for(const width of [390,1366]){
    const page=await browser.newPage({viewport:{width,height:850},reducedMotion:'reduce'});
    page.setDefaultTimeout(5500);
    const button=name=>page.getByRole('button',{name,exact:typeof name==='string'});
    const issues=[];
    let loggedIn=false;
    await page.addInitScript(t=>localStorage.setItem('overline.theme',t),theme);
    page.on('pageerror',e=>issues.push(e.name));
    await page.route('**/*',r=>{
      const req=r.request(), url=new URL(req.url());
      if(url.origin!==origin||req.method()!=='GET'||req.url().includes('i-012345')){
        issues.push('unexpected request'); return r.abort();
      }
      const path=url.pathname;
      if(path==='/app/auth/session')return r.fulfill({json:loggedIn?{user:{name:'Sam'},workspace,workspaces:[workspace]}:{user:null}});
      if(path==='/app/api/workspace')return r.fulfill({json:{monitorLimit:3,serverLimit:2,hookLimit:3}});
      if(path.startsWith('/app/api/'))return r.fulfill({json:{items:[],plans:[],events:[]}});
      return r.continue();
    });
    async function shot(name){
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.SCREEN_DIR) await page.screenshot({path:process.env.SCREEN_DIR+'/'+name+'-'+theme+'-'+width+'.png',animations:'disabled'});
    }
    await page.goto(origin+'/connect#request=00000000-0000-4000-8000-000000000001');
    await button('Create a free account').waitFor();
    await shot('account');
    await button(/Already have an account/).press('Enter');
    await button('Sign in with a passkey').waitFor();
    loggedIn=true;
    await page.goto(origin+'/app#monitors');
    if(width===390)await button('Menu').click();
    await button('Add monitoring').press('Enter');
    await button(/^Cloud VM/).waitFor();
    await shot('targets');
    await button(/^Cloud VM/).click();
    await page.getByText('Find a VM with AWS').click();
    const field=page.getByLabel('VM inventory');
    await field.fill('[{"unexpected":42}]');
    await page.getByText(/Use the JSON array/).waitFor();
    const next=button('Continue to server setup');
    assert.ok(await next.isDisabled());
    await field.fill(providers.AWS.sample);
    await page.getByLabel('Choose a VM').selectOption({index:1});
    await shot('cloud');
    await next.click();
    await page.getByText(/Confirm the remote machine/).waitFor();
    await page.getByText(/i-0123456789abcdef0/).waitFor();
    await button('Install manually').click();
    await page.getByText('Select the target operating system.').waitFor();
    assert.equal(await page.locator('.agent-os [aria-pressed=true]').count(),0);
    await button(/^Linux/).click();
    assert.equal(await page.locator('.agent-os [aria-pressed=true]').count(),1);
    await page.keyboard.press('Escape');
    await page.getByLabel('Server name').waitFor({state:'hidden'});
    assert.deepEqual(issues,[]);
    await page.close();
    console.log('PASS',theme,width);
  }
}finally{await browser.close();site.closeAllConnections();site.close();}
