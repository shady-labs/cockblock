import { traceSvg } from './trace.mjs';

const $ = id => document.getElementById(id);
const tabs = [...document.querySelectorAll('[data-tab]')];
const modes = document.querySelectorAll('[data-mode]');
const paths = ['M2 12h5l3-8 4 16 3-8h5','M3 4h18v6H3zM3 14h18v6H3zM6 7h2M6 17h2','M5 16h14l-2-4V9a5 5 0 0 0-10 0v3ZM10 20h4','M3 4h18v16H3zM3 9h18M7 13h5M7 16h8'];
let active = 'monitors';
let outage = false;
let tick = 0;
const examples = {
  monitors: [['Production API','HTTP','84 ms'],['Storefront','HTTP','122 ms'],['PostgreSQL','TCP','36 ms'],['Daily backup','Heartbeat','On time']],
  infrastructure: [['api-mumbai','CPU','34%'],['db-london','CPU','52%'],['cache-singapore','CPU','28%'],['jobs-berlin','CPU','19%']],
  alerts: [['On-call','Webhook','Delivered'],['Infrastructure','Webhook','Enabled'],['Storefront','Webhook','Enabled'],['Daily backup','Webhook','Enabled']],
  status: [['Production API','Monitor','Public'],['Storefront','Monitor','Public'],['File storage','Manual','Public'],['Email delivery','Manual','Public']]
};
function render() {
  for (const button of tabs) {
    button.setAttribute('aria-pressed',button.dataset.tab === active);
    if (button.dataset.tab === active) $('heading').textContent = button.textContent;
  }
  $('signals').innerHTML = examples[active].map(([name,type,value],i) => {
    const fail = outage && i === 0;
    const infra = active === 'infrastructure';
    const alert = active === 'alerts';
    const tone = fail && !alert ? (infra ? 'degraded' : 'down') : 'operational';
    const state = alert ? (fail ? 'Delivered' : 'Enabled') : infra ? (fail ? 'High usage' : 'Online') : fail ? 'Down' : 'Operational';
    const points = Array.from({length:36},(_,j) => {
      const x = i*13+j+tick;
      return fail && j>=31 ? 43 : 23+6*Math.sin(x*.64)+3*Math.sin(x*1.6)+(x%17===0?10:0);
    });
    const detail = fail ? ({ monitors:'503',infrastructure:'96%',alerts:'Outage',status:'Incident' })[active] : value;
    return '<div class="signal"><strong>'+name+'<small>'+type+'</small></strong><div class="check-strip" aria-hidden="true">'+traceSvg(points,i,false)+'</div><span class="value">'+detail+'</span><span class="pill '+tone+'">'+state+'</span></div>';
  }).join('');
  $('drill').textContent = outage ? 'Restore API' : 'Simulate outage';
  const demoURL = '/demo' + (outage ? '?outage=1' : '');
  $('expand').href = demoURL + '#' + active;
  for(const link of document.querySelectorAll('.cta a.secondary'))link.href = demoURL;
}
tabs.forEach((button,i) => {
  button.insertAdjacentHTML('afterbegin','<svg class="glyph" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[i]+'"/></svg>');
  button.onclick = () => {active = button.dataset.tab; render();};
});
$('drill').onclick = () => {
  outage = !outage;
  $('result').textContent = outage ? 'API down · Alert sent · Incident opened' : 'API restored · Recovery sent · Incident resolved';
  render();
};
$('result').textContent = 'Explore with simulated data';
render();
$('uptime').innerHTML = traceSvg(Array.from({length:44},(_,i)=>[13,14,30].includes(i)?44:10),'feature');
$('meters').innerHTML = ['CPU','Memory','Disk'].map((name,i) => {
  const percent = [32,66,48][i];
  return '<div class="meter"><b>'+name+'</b><svg viewBox="0 0 250 16" preserveAspectRatio="none" aria-hidden="true"><path stroke="var(--line-strong)" stroke-width="16" stroke-dasharray="3 2" d="M0 8H250"/><path stroke="currentColor" stroke-width="16" stroke-dasharray="3 2" d="M0 8H'+percent*2.5+'"/></svg>'+percent+'%</div>';
}).join('');

// Two fine ribbons frame the dashboard without running behind the headline.
const canvas = $('waves');
const ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let visible = true;
function paint(t) {
  if (!ctx) return;
  const w=canvas.clientWidth, h=canvas.clientHeight;
  const scale=Math.min(2,devicePixelRatio);
  if (canvas.width!==Math.round(w*scale) || canvas.height!==Math.round(h*scale)) {
    canvas.width=Math.round(w*scale); canvas.height=Math.round(h*scale);
    ctx.setTransform(scale,0,0,scale,0,0);
  }
  ctx.clearRect(0,0,w,h);
  const dark=document.documentElement.dataset.theme==='graphite';
  const extent=Math.min(w*.46,Math.max(w*.3,(w-300)/2));
  for (const side of [0,1]) {
    ctx.save();
    if(side){ctx.translate(w,0);ctx.scale(-1,1);}
    const gradient=ctx.createLinearGradient(0,0,extent,0);
    gradient.addColorStop(0,dark?'#ffda24a8':'#eab300ae');
    gradient.addColorStop(.52,dark?'#ffd73087':'#edb900a8');
    gradient.addColorStop(1,'#ffd00000');
    ctx.strokeStyle=gradient;
    ctx.lineWidth=.9;
    for(let k=0;k<37;k++){
      ctx.beginPath();
      const z=k/36;
      for(let j=0;j<=90;j++){
        const x=j/90;
        const y=.28 + .56*x + .25*z + (.125+.055*z)*Math.sin(x*6.5-z*3.2+side*1.8+t) + .09*Math.cos(x*10+z*2+side*.9-t);
        ctx.lineTo(extent*x,h*y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}
function mode(value) {
  document.documentElement.dataset.theme=value;
  for(const button of modes) button.setAttribute('aria-pressed',button.dataset.mode===value);
  $('theme').setAttribute('aria-label',value==='light'?'Use graphite theme':'Use light theme');
  paint(0);
}
function change(value) {
  mode(value);
  try{localStorage.setItem('overline.theme',value);}catch{}
}
$('theme').onclick=()=>change(document.documentElement.dataset.theme==='light'?'graphite':'light');
for(const button of modes) button.onclick=()=>change(button.dataset.mode);
mode(document.documentElement.dataset.theme);
addEventListener('resize',()=>paint(0));
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;}).observe(canvas);
let last=0;
function frame(now){
  if(motion.matches)return;
  if(visible && now-last>50){paint(.38*Math.sin(now/3200));last=now;}
  requestAnimationFrame(frame);
}
motion.onchange=()=>{if(!motion.matches) requestAnimationFrame(frame);else paint(0);};
requestAnimationFrame(frame);
setInterval(()=>{if(!document.hidden && !motion.matches && $('signals').getBoundingClientRect().bottom>0){tick++;render();}},3200);
