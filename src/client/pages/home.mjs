import { traceSvg } from '../components/trace.mjs';

const $ = id => document.getElementById(id);
const tabs = [...document.querySelectorAll('[data-tab]')];
const modes = document.querySelectorAll('[data-mode]');
let active = 'monitors';
let outage = false;
let tick = 0;
const examples = {
  monitors: [['Production API','HTTP','84 ms'],['Storefront','HTTP','122 ms'],['PostgreSQL','TCP','36 ms'],['Daily backup','Heartbeat','On time']],
  infrastructure: [['api-mumbai','CPU','34%'],['db-london','CPU','52%'],['cache-singapore','CPU','28%'],['jobs-berlin','CPU','19%']],
  alerts: [['On-call','Webhook','Delivered'],['Infrastructure','Webhook','Enabled'],['Storefront','Webhook','Enabled'],['Daily backup','Webhook','Enabled']],
  status: [['Production API','Monitor','Public'],['Storefront','Monitor','Public'],['File storage','Manual','Public'],['Email delivery','Manual','Public']]
};
const motion = matchMedia('(prefers-reduced-motion: reduce)');
function latency(n) {
  const base = 71 + 13*Math.sin(n*1.8) + 16*Math.cos(n*.42) + 10*Math.sin(n*.21);
  return Math.round(base + 139*Math.exp(-(((n%60)-18)**2)/5) + 79*Math.exp(-(((n%60)-42)**2)/13));
}
const samples = Array.from({length:60}, (_,n) => ({ms:latency(n),failed:false}));
function record() {
  samples.shift();
  samples.push({ms:outage ? 358 + tick%9*7 : latency(60+tick),failed:outage});
  tick++;
}
function draw() {
  const last = samples.at(-1);
  const scale = Math.max(240, ...samples.map(s => s.ms));
  $('code').textContent = last.failed ? '503 unavailable' : '200 OK';
  $('latency').textContent = last.ms + ' ms';
  const value = $('signals').querySelector('.signal span');
  if (active==='monitors' && !outage && value) value.textContent = last.ms + ' ms';
  $('graph').innerHTML = '<svg viewBox="0 0 600 128" preserveAspectRatio="none">' + samples.map(({ms,failed},i) => {
    const height = Math.min(126,Math.max(6,Math.round(ms/scale*21)*6));
    return '<path class="'+(failed?'failed':'pass')+'" d="M'+(i*10+5)+' 128v-'+height+'"/>';
  }).join('') + '</svg>';
}
function render() {
  for (const button of tabs) button.setAttribute('aria-pressed',button.dataset.tab === active);
  $('signals').innerHTML = examples[active].map(([name,type,value],i) => {
    const fail = outage && i === 0;
    const infra = active === 'infrastructure';
    const alert = active === 'alerts';
    const state = alert ? (fail ? 'delivered' : 'enabled') : infra ? (fail ? 'high cpu' : 'online') : fail ? 'down' : 'up';
    const detail = fail ? ({monitors:'503',infrastructure:'96%',alerts:'Outage',status:'Incident'})[active] : active==='monitors' && i===0 ? samples.at(-1).ms+' ms' : value;
    return '<div class="signal'+(fail && !alert?' issue':'')+'"><strong><i></i>'+name+'</strong><small>'+type+'</small><span>'+detail+'</span><b>'+state+'</b></div>';
  }).join('');
  $('drill').textContent = outage ? 'Restore API' : 'Simulate outage';
  const demoURL = '/demo' + (outage ? '?outage=1' : '');
  $('expand').href = demoURL + '#' + active;
  for(const link of document.querySelectorAll('.cta a.secondary'))link.href = demoURL;
}
for(const button of tabs)button.onclick=()=>{active=button.dataset.tab;render();};
$('drill').onclick = () => {
  outage = !outage;
  $('result').textContent = outage ? 'API down → Alert sent → Incident opened' : 'API up → Recovery sent → Incident resolved';
  $('graph').closest('.stage').classList.toggle('outage',outage);
  for(let i=0;i<3;i++)record();
  draw();
  render();
};
draw();
render();
$('uptime').innerHTML = traceSvg(Array.from({length:44},(_,i)=>[13,14,30].includes(i)?44:10),'feature');
$('meters').innerHTML = ['CPU','Memory','Disk'].map((name,i) => {
  const percent = [32,66,48][i];
  return '<div class="meter"><b>'+name+'</b><svg viewBox="0 0 250 16" preserveAspectRatio="none" aria-hidden="true"><path stroke="var(--line-strong)" stroke-width="16" stroke-dasharray="3 2" d="M0 8H250"/><path stroke="currentColor" stroke-width="16" stroke-dasharray="3 2" d="M0 8H'+percent*2.5+'"/></svg>'+percent+'%</div>';
}).join('');

function mode(value) {
  document.documentElement.dataset.theme=value;
  for(const button of modes) button.setAttribute('aria-pressed',button.dataset.mode===value);
  $('theme').setAttribute('aria-label',value==='light'?'Use graphite theme':'Use light theme');
}
function change(value) {
  mode(value);
  try{localStorage.setItem('overline.theme',value);}catch{}
}
$('theme').onclick=()=>change(document.documentElement.dataset.theme==='light'?'graphite':'light');
for(const button of modes) button.onclick=()=>change(button.dataset.mode);
mode(document.documentElement.dataset.theme);
setInterval(()=>{
  if(!document.hidden && !motion.matches && $('signals').getBoundingClientRect().bottom>0) {record(); draw();}
},1800);
