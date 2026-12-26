// Requires a fresh disposable localhost API, web gateway and TLS test database only.
// Simulates a private headless terminal. Never log a link, credential or request body.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin='http://localhost:34875';
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage();
  page.setDefaultTimeout(9500);
  await page.route('**/*',route=>new URL(route.request().url()).origin===origin ? route.continue():route.abort());
  const client=await page.context().newCDPSession(page);
  await client.send('WebAuthn.enable');
  await client.send('WebAuthn.addVirtualAuthenticator',{options:{
    protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,
    isUserVerified:true,automaticPresenceSimulation:true,
  }});
  const button=name=>page.getByRole('button',{name,exact:true});
  const see=text=>page.getByText(text).first().waitFor();
  async function host(path,body,key='',expected=200){
    const headers={'Content-Type':'application/json'};
    if(key)headers.authorization='Bearer '+key;
    const result=await fetch(origin+'/v1/'+path,{method:'POST',headers,body:JSON.stringify(body),redirect:'error'});
    assert.equal(result.status,expected,path);
    if(expected===200)return path==='agent/claim'?(await result.text()).trim():result.json();
  }
  const get=async path=>{
    const r=await page.request.get(origin+'/app/api/'+path);
    assert.equal(r.status(),200,path);
    return (await r.json()).items;
  };
  const manual=process.argv.includes('--manual');
  const both=manual||process.argv.includes('--both');
  const monitorTarget=manual?'example.com:443':both?'https://example.com/health':undefined;
  const req=await host('authorization/start',{client:'machine',monitorTarget:manual?undefined:monitorTarget,name:'remote-api',platform:'linux',access:'enroll'});
  await page.goto(origin+'/connect#request='+req.id);
  await button('Create a free account').press('Enter');
  await page.getByLabel('Workspace name').fill('Remote rehearsal');
  await page.getByLabel('Username').fill('vm-'+Date.now().toString(36));
  await button('Create account with a passkey').click();
  await see('Connect remote-api?');
  assert.ok(page.url().endsWith('#request='+req.id));
  console.log('PASS New account returned to the same approval');
  await page.getByLabel('8-character code').fill(req.code);
  if(manual){
    assert.equal(req.monitorTarget,undefined);
    await button('Both').click();
    await page.getByLabel('Public URL or host:port').fill(monitorTarget);
  }else if(both){
    assert.equal(req.monitorTarget,monitorTarget);
    await see(monitorTarget);
  }
  await button(both?'Connect & monitor':'Connect machine').click();
  await see('Connecting your machine');
  const poll=progress=>host('authorization/poll',{id:req.id,client:'machine',verifier:req.verifier,progress});
  const ticket=await poll('');
  const token=await host('agent/claim',{},ticket.install);
  await poll('running');
  assert.equal(await page.getByText('Your machine is monitored.').count(),0);
  assert.equal((await get('monitors')).length,0);
  if(both)await page.goto('about:blank');
  await host('agent/report',{os:'linux',kernel:'fixture',arch:'amd64',cores:2,uptime:40,cpu:12,memory:8000,memoryUsed:3000,disk:12000,diskUsed:100,tx:0,rx:0},token,204);
  if(both)await page.goto(origin+'/connect#request='+req.id);
  await see('Your machine is monitored');
  const servers=await get('servers');
  assert.equal(servers.length,1);
  assert.equal(servers[0].history.length,1);
  if(both){
    await see('Uptime monitor created and linked');
    const [check]=await get('monitors');
    assert.equal(check.target,monitorTarget);
    assert.equal(check.published,false);
    assert.deepEqual(await get('links'),[{serverId:servers[0].id,monitorId:check.id}]);
    await page.getByRole('link',{name:'View server'}).click();
    await button('Add uptime coverage').click();
    await page.getByLabel('Public URL or host:port').fill(monitorTarget);
    await button('Add & link').click();
    await see('Existing monitor linked.');
    assert.equal((await get('monitors')).length,1);
    assert.equal((await get('links')).length,1);
    console.log('PASS',manual?'browser entry':'installer proposal','one approval, automatic creation without a browser, exact link and duplicate-safe reuse');
  }else{
    assert.equal((await get('monitors')).length,0);
    console.log('PASS First report gated completion, one server and zero implicit monitors');
    await page.getByRole('link',{name:'Add uptime check'}).click();
    await page.getByLabel('Link to server').locator('option:checked').filter({hasText:/remote-api/}).waitFor({state:'attached'});
    await page.locator('[name=target]').fill('https://example.com/');
    await button('Create monitor').click();
    await page.locator('dialog').waitFor({state:'detached'});
    const monitors=await get('monitors');
    assert.equal(monitors.length,1);
    const pair={serverId:servers[0].id,monitorId:monitors[0].id};
    assert.deepEqual(await get('links'),[pair]);
    await button('example.com').click();
    await page.getByRole('link',{name:'remote-api',exact:true}).click();
    await page.getByRole('link',{name:'example.com',exact:true}).waitFor();
    await page.reload();
    await page.getByRole('link',{name:'example.com',exact:true}).waitFor();
    assert.deepEqual(await get('links'),[pair]);
    console.log('PASS Linked check persisted across both views and reload');
  }
  await page.close();
} catch(e) {
  console.error('Rehearsal failure',e.name,e.message.split('\n')[0].split('#')[0],e.stack?.split('\n').find(l=>l.includes('check-unified.mjs')));
  process.exitCode=1;
} finally {await browser.close()}
