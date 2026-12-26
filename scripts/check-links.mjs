// Disposable fixture only. No request can reach an external server.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {chromium} from 'playwright';
import {createSite} from '../src/site.mjs';

const site=createServer(createSite('http://127.0.0.1:1',undefined,'')).listen(0,'127.0.0.1');
await once(site,'listening');
const origin='http://127.0.0.1:'+site.address().port;
const browser=await chromium.launch({channel:'chrome'});
try {
  for (const width of [320,390,1366]) for(const theme of ['light','graphite']){
    const p=await browser.newPage({reducedMotion:'reduce',viewport:{width,height:850}});
    p.setDefaultTimeout(6500);
    const errors=[];
    p.on('pageerror',error=>errors.push(error.name));
    await p.addInitScript(style=>localStorage.setItem('overline.theme',style),theme);
    await p.route('**/*',r=>new URL(r.request().url()).origin===origin && r.request().method()==='GET'?r.continue():r.abort());
    await p.goto(origin+'/demo#infrastructure');
    const button=name=>p.getByRole('button',{name,exact:true});
    const linked=p.locator('.linked-panel');
    const fit=async name=>{
      await linked.scrollIntoViewIfNeeded();
      assert.ok(await linked.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.SCREEN_DIR&&width!==320)await p.screenshot({path:process.env.SCREEN_DIR+'/links-'+name+'-'+theme+'-'+width+'.png'});
    };
    await linked.getByText('Production API').waitFor();
    await fit('host');
    await linked.getByText('Production API').click();
    await linked.getByText('api-mumbai').waitFor();
    await linked.getByText(/CPU .*RAM .*Reported/).waitFor();
    await fit('monitor');
    await button('Link server').press('Enter');
    const pick=p.getByLabel('Existing server',{exact:true});
    await pick.selectOption({index:1});
    await button('Confirm link').press('Enter');
    await button('Unlink db-london').click();
    await button('Confirm unlink').click();
    await button('Unlink db-london').waitFor({state:'detached'});
    await linked.getByText('api-mumbai').click();
    await button('Link monitor').click();
    await p.getByLabel('Existing monitor',{exact:true}).selectOption({index:1});
    await button('Confirm link').click();
    await linked.getByText('Storefront').waitFor();
    await linked.getByText('Add monitor').click();
    const select=p.getByLabel('Link to server');
    await select.locator('option:checked').filter({hasText:/api-mumbai/}).waitFor({state:'attached'});
    await p.locator('[name=target]').fill('https://api.orbit.example/health');
    await button('Create monitor').click();
    await p.getByText(/Already monitored/).waitFor();
    await p.locator('[name=target]').fill('https://new.example');
    await button('Create monitor').click();
    await p.getByText(/new.example linked to api-mumbai/).waitFor();
    await button('new.example').click();
    await linked.getByText('api-mumbai').waitFor();
    await p.goto(origin+'/demo#infrastructure?server=missing');
    await p.getByText(/That server is unavailable/).waitFor();
    assert.equal(await button('Link monitor').count(),0);
    assert.deepEqual(errors,[]);
    await p.close();
    console.log('Verified both link directions, duplicate guard and missing host',width,theme);
  }
}finally{await browser.close();site.closeAllConnections();site.close();}
