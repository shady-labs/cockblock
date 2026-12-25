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
 for(const width of [390,1366]) for(const theme of ['light','graphite']){
  const p=await browser.newPage({viewport:{width,height:850}});
  p.setDefaultTimeout(5000);
  const errors=[],deletes=[],writes=[],posts=[];
  let rows=['Alpha','Beta'], tick=0;
  const workspace={slug:'orbit',name:'Orbit Labs'};
  const sample={id:'api',name:'API gateway',type:'http',target:'https://api.example.org/',status:'operational',
   checkedAt:Date.now()-3600000,intervalSeconds:120,failureThreshold:2,visibility:'private',recentChecks:[]};
  p.on('pageerror',err=>errors.push(err.name));
  await p.addInitScript(t=>localStorage.setItem('overline.theme',t),theme);
  await p.route('**/*',route=>{
    const req=route.request(), url=new URL(req.url()), path=url.pathname.replace('/app/api','');
    if(url.origin!==origin)return route.abort();
    const json=data=>route.fulfill({json:data});
    if(path==='/app/auth/session')return json({user:{name:'Sam'},workspace,workspaces:[workspace]});
    if(path==='/servers'){tick++;return json({items:rows.map(name=>({id:name.toLowerCase(),name,state:'pending',history:[]}))});}
    if(req.method()==='DELETE'){deletes.push(path);return route.fulfill({status:204});}
    if(req.method()==='PATCH'){writes.push(req.postDataJSON());return json(sample);}
    if(path==='/webhooks')return json({items:[{id:'hook',name:'Incident bot',enabled:true,event:'both'}]});
    if(path==='/webhooks/hook/test')return json({deliveryId:'new'});
    if(path==='/deliveries')return json({items:['old','new'].map(id=>({
      id,subscription:'hook',event:'test',created:Date.now(),state:id==='old'?'delivered':'failed',
      detail:id==='old'?'Accepted':'Receiver unavailable'
    }))});
    if(req.method()==='POST'){posts.push(path);return json({});}
    if(path==='/monitors')return json({items:[sample]});
    if(path==='/status-page')return json({title:'Orbit',path:'/status/orbit',enabled:false,theme});
    if(path==='/status-page/components')return json({items:[],monitors:[]});
    if(path==='/developers/activity')return json({events:[],plans:[]});
    if(url.pathname.startsWith('/app/api/'))return json({items:[]});
    return route.continue();
  });
  const button=name=>p.getByRole('button',{name,exact:true});
  const fit=async k=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),k);
    assert.match(await p.evaluate(()=>getComputedStyle(document.body).backgroundImage),/radial-gradient/);
    if(process.env.SCREEN_DIR)await p.screenshot({path:process.env.SCREEN_DIR+'/'+k+'-'+theme+'-'+width+'.png'});
  };
  await p.goto(origin+'/app#infrastructure');
  await p.getByText('Manage server').click();
  await button('Remove server').click();
  await p.getByRole('dialog',{name:'Remove Alpha?'}).waitFor();
  const refresh=async names=>{
    rows=names;const before=tick;
    await p.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    await p.waitForResponse(r=>r.url().endsWith('/api/servers'));
    assert.ok(tick>before);
  };
  await refresh(['Beta','Alpha']);
  await fit('confirm');
  await refresh(['Beta']);
  await p.locator('dialog').waitFor({state:'detached'});
  assert.deepEqual(deletes,[]);
  await p.reload();
  await p.getByText('Manage server').click();
  await button('Remove server').click();
  await p.getByRole('dialog',{name:'Remove Beta?'}).getByRole('button',{name:'Remove server'}).click();
  await p.locator('dialog').waitFor({state:'detached'});
  assert.deepEqual(deletes,['/servers/beta']);
  await p.goto(origin+'/app#monitors');
  await p.getByText('Stale',{exact:true}).waitFor();
  await button('API gateway').click();
  await button('Edit monitor').click();
  await p.locator('input[name=target]').fill('https://new.example.org/?q=test');
  await fit('replacement');
  await button('Replace target').click();
  assert.equal(writes.length,0);
  await button('Cancel').click();
  await button('API gateway').click();await button('Edit monitor').click();
  await p.locator('input[name=target]').fill('https://new.example.org/');
  await p.getByRole('checkbox',{name:/history will be lost/}).check();
  await button('Replace target').click();
  await p.locator('dialog').waitFor({state:'detached'});
  assert.equal(writes[0].expectedTarget,sample.target);
  assert.equal(writes[0].replaceTarget,true);
  await p.goto(origin+'/app#status');
  await button('Post incident').click();
  await p.locator('input[name=title]').fill('Delay');
  await p.locator('textarea[name=message]').fill('Investigating');
  await p.locator('dialog').getByRole('button',{name:'Post incident'}).press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.name),'impact');
  assert.equal(posts.length,0);
  await fit('impact');
  await p.keyboard.press('m');await p.keyboard.press('Tab');assert.equal(await p.locator('select[name=impact]').inputValue(),'minor');
  await p.locator('dialog').getByRole('button',{name:'Post incident'}).press('Enter');
  await p.locator('dialog').waitFor({state:'detached'});
  assert.deepEqual(posts,['/incidents']);
  await p.goto(origin+'/app#alerts');
  await button('Send test').click();
  await p.getByRole('status').filter({hasText:/Test · failed .*Receiver unavailable/}).waitFor();
  await fit('delivery');
  for(const [hash,selector] of [['monitors','.monitor-line'],['infrastructure','.metric-tile'],['alerts','table'],['status','.publishing-strip'],['developers','.dev-tools']]){
    await p.goto(origin+'/demo#'+hash);
    await p.locator(selector).first().waitFor();
    await fit(hash);
  }
  assert.deepEqual(errors,[]);
  console.log('quality',theme,width,'passed');await p.close();
 }
}finally{await browser.close();site.closeAllConnections();site.close();}
