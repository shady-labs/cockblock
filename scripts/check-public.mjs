import {chromium} from 'playwright';
import {createSite} from '../src/site.mjs';
import {createServer} from 'node:http';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
const shots=process.env.SCREEN_DIR;
if(shots) mkdirSync(shots,{recursive:true});
async function start(handler) {
 const server=createServer(handler).listen(0,'127.0.0.1');
 await once(server,'listening');
 return {origin:'http://127.0.0.1:'+server.address().port,close(){server.closeAllConnections();server.close()}};
}
const browser=await chromium.launch({channel:'chrome'});
let errors=0;
async function check(theme,width){
 let stale=true,active=false;
 const fail=(...x)=>{errors++;console.log('FAIL',theme,width,...x)};
 const api=await start((req,res)=>{
   if(req.method!=='GET'||req.headers.cookie)fail('unexpected private request');
   const now=Date.now(),checked=now-(stale?350000:8000);
   const windows=[1,7,30,90].map(days=>{
     const n=days===1?24:days===7?28:days;
     return {days,until:now,since:checked-7*3600000,observed:checked,total:10,passing:9,
       buckets:[{slot:n-2,total:6,passing:5,state:'down',latency:420},{slot:n-1,total:4,passing:4,state:'operational',latency:85}]};
   });
   res.setHeader('content-type','application/json');
   if(req.url==='/v1/radar')return res.end(JSON.stringify({serverTime:now,items:[{slug:'down-bad',name:'Gateway',state:'operational',period:60,checked,windows,incidents:[],samples:[{time:checked,latency:stale?230:85,state:'operational'}]}]}));
   if(req.url.startsWith('/status/orbit'))return res.end(JSON.stringify({theme,title:'Orbit Labs',updatedAt:new Date(now).toISOString(),components:[
    {id:'m',name:'Office',state:'operational',source:'manual'},
    {id:'a',name:'API',source:'monitor',state:'operational',checkedAt:checked,intervalSeconds:60,freshness:stale?'stale':'fresh',windows}
   ],incidents:active?[{id:'i',state:'investigating',impact:'minor',title:'Order delay',opened:now-360000,updates:[{time:now-360000,state:'investigating',message:'Earlier note'},{time:now-5000,state:'investigating',message:'Latest note'}]}]:[]}));
   if(req.url!=='/favicon.ico')fail('unexpected upstream',req.url);
   res.writeHead(404);res.end('{}');
 });
 const site=await start(createSite(api.origin,undefined,''));
 const page=await browser.newPage({viewport:{width,height:850}});
 page.setDefaultTimeout(6500);
 await page.addInitScript(t=>localStorage.setItem('overline.theme',t),theme);
 page.on('pageerror',e=>fail('uncaught',e.message.slice(0,200)));
 const see=t=>page.getByText(t).first().waitFor(),goto=s=>page.goto(site.origin+s);
 const button=name=>page.getByRole('button',{name,exact:true}).first();
 const refresh=()=>page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
 async function snap(name){
   await page.evaluate(()=>document.fonts.ready);
   const [current,dots,overflow,hero]=await page.evaluate(()=>[document.documentElement.dataset.theme,getComputedStyle(document.body).backgroundImage.includes('radial-gradient'),document.documentElement.scrollWidth-innerWidth,document.querySelector('.hero')&&getComputedStyle(document.querySelector('.hero')).backgroundImage]);
   if(current!==theme||!dots||overflow>0)fail(name,{current,dots,overflow});
   if(hero && hero.includes("linear-gradient"))console.log("hero grid overlay",theme,width);
   if(await page.getByText(/\bRadar\b/).count())fail(name,'uppercase radar');
   if(shots) await page.screenshot({path:shots+'/'+name+'-'+theme+'-'+width+'.png',animations:'disabled'});
 }
 async function chart(slots) {
   const el=page.getByRole('slider').first();
   assert.equal(await el.getAttribute('aria-valuemax'),String(slots));
   for(const key of ['Home','End']){
     await el.press(key);
     const tip=page.locator('.reading-tip').first();
     await tip.waitFor();
     const pos=await tip.boundingBox();
     if(!pos||pos.x<0||pos.x+pos.width>width)fail('tooltip overflow',pos);
     assert.match(await el.getAttribute('aria-valuetext'),key==='Home'?/No checks/:/Checks 4/);
   }
   await el.press('Escape');
 }
 try{
   await goto('/');await see('Stale / HTTPS');await snap('home');
   stale=false;await refresh();await see('Live / HTTPS');await see('85 ms');
   await button('24h').press('Enter');await see('2/24 intervals with data');await chart(24);
   await goto('/radar');await see('7h observed');await button('7d').press('Enter');await see('2/28 intervals with data');await chart(28);await snap('radar');
   await page.getByRole('link',{name:'Gateway',exact:true}).press('Enter');await see('9 / 10 passing');await button('24h').press('Enter');await chart(24);await snap('detail');
   await goto('/docs');await page.getByText('Developer formats').press('Enter');await button('Copy for AI').waitFor();await snap('docs');
   await page.getByRole('link',{name:'Connect a machine →'}).press('Enter');await page.waitForURL('**/docs#servers');
   await goto('/changelog');await see('Workspace setup');await snap('changes');
   await goto('/demo');await button('Simulate outage').press('Enter');await see('View alert');await snap('demo');await button('Restore API').click();await see('API restored');
   stale=true;await goto('/status/orbit');await see('Page refreshed');await see('Some checks are overdue');await snap('overdue');
   await button('24h').press('Enter');await see('10 checks · 24h');await chart(24);
   stale=false;await refresh();await see('All services operational');await snap('status');
   active=true;await refresh();await see('Page-wide incident');await see('Latest note');await page.getByText('Earlier updates').press('Enter');await see('Earlier note');await snap('incident');
   console.log(theme,width,'finished');
 }catch(e){fail(page.url(),e.message.slice(0,420));console.log((await page.locator('body').innerText()).slice(0,480));}
 finally{await page.close();api.close();site.close();}
}
try{await Promise.all(['light','graphite'].flatMap(t=>(process.env.PHONE_ONLY?[320]:[390,1366]).map(w=>check(t,w))))}finally{await browser.close()}
if(errors)process.exitCode=1;
