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
  for (const width of [320,390,1366]) for (const theme of ['light','graphite']) {
    const p=await browser.newPage({reducedMotion:'reduce',viewport:{width,height:850}});
    p.setDefaultTimeout(5000);
    const errors=[], writes=[];
    const workspace={slug:'orbit',name:'Orbit Labs'};
    const stamp=new Date('2026-12-25T10:00:00Z').getTime();
    const history=[{os:'windows',time:stamp,cpu:13,memory:100,memoryUsed:26,disk:100,diskUsed:49,
      rx:1000,tx:2100,kernel:'10.0',arch:'amd64',uptime:700}];
    const alpha={id:'alpha',name:'api-mumbai',state:'online',history,
      agent:{kind:'windows',version:'v1.4.0',managed:true,state:'current',checkedAt:stamp,updatedAt:stamp},
      updatePolicy:{automatic:true,pin:'',windowUTC:'',checkId:0}};
    const beta={id:'beta',name:'db-london',state:'online',history};
    let rows=[alpha,beta];
    p.on('pageerror',err=>errors.push(err.message));
    await p.addInitScript(t=>localStorage.setItem('overline.theme',t),theme);
    await p.route('**/*',route=>{
      const req=route.request(), url=new URL(req.url()), path=url.pathname.replace('/app/api','');
      if(url.origin!==origin)return route.abort();
      const json=data=>route.fulfill({json:data});
      if(path==='/app/auth/session')return json({user:{name:'Sam'},workspace,workspaces:[workspace]});
      if(path==='/servers')return json({items:rows});
      if(req.method()==='POST') {
        const body=req.postDataJSON();
        writes.push({path,workspace:req.headers()['x-downbad-workspace'],body});
        Object.assign(alpha.updatePolicy,body.check?{checkId:stamp}:body);
        return json(alpha.updatePolicy);
      }
      if(path==='/developers/activity')return json({events:[],plans:[]});
      if(url.pathname.startsWith('/app/api/'))return json({items:[]});
      return route.continue();
    });
    const dialog=p.getByRole('dialog',{name:'Agent updates'});
    const button=name=>p.getByRole('button',{name,exact:true});
    const refresh=async()=>{
      const response=p.waitForResponse(r=>r.url().endsWith('/api/servers'));
      await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
      await response;
    };
    const fit=async suffix=>{
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      if(process.env.SCREEN_DIR && width!==320) await p.screenshot({path:process.env.SCREEN_DIR+'/lifecycle-'+suffix+'-'+theme+'-'+width+'.png'});
    };
    await p.goto(origin+'/app#infrastructure');
    await button('Agent updates').focus();
    await p.keyboard.press('Enter');
    await dialog.getByText('Up to date').waitFor();
    await fit('settings');
    await button('Check for updates').click();
    await dialog.getByText('Check requested').waitFor();
    assert.ok(await button('Check for updates').isDisabled());
    assert.deepEqual(writes,[{path:'/servers/alpha/updates',workspace:'orbit',body:{check:true}}]);
    rows.reverse();
    Object.assign(alpha.agent,{checkId:stamp,state:'rolled_back'});
    await refresh();
    await dialog.getByText('Rolled back').waitFor();
    await dialog.getByLabel('Automatic updates').uncheck();
    await dialog.getByText('Version pin and maintenance window').click();
    await dialog.getByLabel('Version pin',{exact:true}).fill('v1.0.0');
    await button('Save settings').click();
    await dialog.getByRole('alert').waitFor();
    assert.equal(writes.length,1);
    await dialog.getByLabel('Version pin',{exact:true}).fill('v1.4.0');
    await dialog.getByLabel('Start · UTC').fill('23:10');
    await dialog.getByLabel('End · UTC').fill('00:05');
    await button('Save settings').click();
    await dialog.waitFor({state:'hidden'});
    assert.deepEqual(writes[1],{path:'/servers/alpha/updates',workspace:'orbit',body:{automatic:false,pin:'v1.4.0',windowUTC:'23:10-00:05'}});
    await button('Agent updates · Rolled back').click();
    await dialog.getByText('Update manually').click();
    assert.match(await dialog.getByLabel('Manual update command').inputValue(),/updates apply/);
    rows=[beta];
    await refresh();
    await dialog.waitFor({state:'hidden'});
    await button('Agent updates').click();
    const command=dialog.getByLabel('Enable updates command');
    assert.match(await command.inputValue(),/Get-FileHash.*updates enable/);
    await fit('existing');
    await button('macOS').click();
    assert.match(await command.inputValue(),/shasum.*updates enable/);
    await button('Linux').click();
    assert.match(await command.inputValue(),/sha256sum.*updates enable/);
    await dialog.getByLabel('Native systemd installation').check();
    assert.match(await command.inputValue(),/updates enable linux/);
    await p.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.equal(writes.length,2);
    assert.deepEqual(errors,[]);
    await p.goto(origin+'/demo#infrastructure');
    await button('Agent updates').click();
    await dialog.getByText(/Simulated settings/).waitFor();
    assert.equal(await dialog.locator('textarea').count(),0);
    await dialog.getByLabel('Automatic updates').uncheck();
    await button('Save settings').click();
    await dialog.waitFor({state:'hidden'});
    await button('Agent updates').click();
    assert.ok(!await dialog.getByLabel('Automatic updates').isChecked());
    assert.equal(await dialog.locator('textarea').count(),0);
    assert.equal(writes.length,2);
    assert.deepEqual(errors,[]);
    await p.close();
    console.log('Verified agent update controls',theme,width);
  }
} finally {
  await browser.close();
  site.close();
}
