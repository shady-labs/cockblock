const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c =>
  ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const time = value => value ? new Date(Number(value)).toLocaleString() : 'Never';
const when = value => '<span class="metric">'+esc(time(value))+'</span>';
const pill = (label,tone='operational') => '<span class="pill '+tone+'">'+esc(label)+'</span>';
const action = (kind,target,label,style='secondary') =>
  '<button class="button compact '+style+'" data-kind="'+kind+'" data-target="'+esc(target)+'">'+label+'</button>';
const tabs = {overview:'Overview',workspaces:'Workspaces',users:'Users',fleet:'Infrastructure',monitoring:'Monitoring',audit:'Audit log'};
const dialog = $('dialog');
let data, expiry, revision = 0;
const tab = () => Object.hasOwn(tabs,location.hash.slice(1)) ? location.hash.slice(1) : 'overview';

async function request(payload) {
  const res = await fetch(payload ? '/admin/manage' : '/admin/overview', {
    method:payload?'POST':'GET', cache:'no-store',
    headers:payload?{'Content-Type':'application/json'}:{}, body:payload?JSON.stringify(payload):undefined
  });
  if (res.status===401) location.replace('/app?admin-login');
  if (res.status===403 && !payload) location.replace('/app');
  const result = await res.json();
  if (!res.ok) throw new Error(result.error || 'Request failed.');
  return result;
}

function table(name,columns,rows) {
  return '<section class="card"><div class="table-header"><h2 class="card-title">'+name+'</h2><span class="metric">'+rows.length+'</span></div>' +
    (rows.length ? '<div class="table-wrap"><table class="data-table" aria-label="'+name+'"><thead><tr>'+
      columns.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(row=>'<tr>'+row.map((cell,i)=>'<td><span class="cell-label">'+columns[i]+'</span><div class="cell-value">'+cell+'</div></td>').join('')+'</tr>').join('')+
      '</tbody></table></div>' : '<p class="card-body hint">No matching records.</p>')+'</section>';
}
function render(){
  if(!data)return;
  const key=tab();
  const overview=key==='overview';
  $('tabs').innerHTML=Object.entries(tabs).map(([id,label])=>'<a href="#'+id+'"'+(key===id?' aria-current="page"':'')+'>'+label+'</a>').join('');
  $('title').textContent=tabs[key];
  $('actor').textContent='@'+data.handle;
  $('updated').textContent='Updated '+time(data.now)+' · Admin access until '+new Date(data.until).toLocaleTimeString();
  $('search').hidden=overview;
  const needle=overview?'':$('search').value.trim().toLowerCase();
  const bySlug = new Map(data.workspaces.map(w=>[w.slug,w]));
  const match = row => Object.values(row).concat(bySlug.get(row.workspace)?.name).join(' ').toLowerCase().includes(needle);
  const entity = (name,detail) => '<strong>'+esc(name)+'</strong><small class="metric">'+esc(detail)+'</small>';
  const visit = slug => action('enter',slug,'Enter ↗');
  const source = slug => entity(bySlug.get(slug)?.name,slug);
  const count = field => data.workspaces.reduce((n,w)=>n+w[field],0);
  let html='';
  if(overview){
    html+='<div class="god-stats">'+[['Users',data.users.length],['Workspaces',data.workspaces.length],['Monitors',data.monitors.length],
      ['Servers',data.servers.length],['Open incidents',count('incidents')]].map(([label,value])=>
      '<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div>';
    html+='<section class="card god-health">'+pill('API online')+pill('Database online')+
      pill(data.worker?'Worker online':'Worker overdue',data.worker?'operational':'down')+
      '<span class="metric">Worker heartbeat · '+esc(time(data.settings.heartbeat))+'</span>'+
      action('capacity','','Account cap · '+Number(data.settings.capacity))+'</section>';
  }
  if(overview||key==='workspaces'){
    html+=table('Workspaces',['Workspace','Owner','Monitors','Servers','Hooks','Open incidents','Manage'],
      data.workspaces.filter(match).map(w=>[source(w.slug),w.handle?'@'+esc(w.handle):'Unlinked',
        w.monitors+' / '+w.monitor_limit,w.servers+' / '+w.server_limit,w.hooks+' / '+w.hook_limit,w.incidents,
        action('policy',w.slug,'Settings','quiet')+visit(w.slug)]));
  }
  if(key==='users'){
    function controls(u) {
      if(u.owner)return 'Protected';
      if(u.admin)return data.canManageAdmins?action('revoke-admin',u.id,'Revoke God Mode','danger'):'Protected';
      return (data.canManageAdmins&&!u.suspended?action('grant-admin',u.id,'Grant God Mode'):'')+
        action('revoke',u.id,'Revoke sessions')+
        (u.suspended?action('restore',u.id,'Restore'):action('suspend',u.id,'Suspend','danger'));
    }
    html+=table('Accounts',['User','Created','Sessions','Access','Manage'],data.users.filter(match).map(u=>[
      entity('@'+u.handle,u.name),when(u.created),u.sessions,u.owner?pill('Owner'):u.admin?pill('Admin'):u.suspended?pill('Suspended','down'):pill('Active'),
      controls(u)]));
  }
  if(key==='fleet'){
    const ratio=(used,total)=>total?Math.floor(100*Number(used)/Number(total))+'%':'—';
    html+=table('Linux servers',['Server','Workspace','Agent','CPU','Memory','Disk','Last report','Manage'],data.servers.filter(match).map(s=>[
      esc(s.name),source(s.workspace),!s.seen?pill('Waiting','pending'):data.now-Number(s.seen)>90000?pill('Offline','down'):pill('Online'),
      s.cpu==null?'—':esc(s.cpu)+'%',ratio(s.used,s.memory),ratio(s.disk_used,s.disk),when(s.seen),visit(s.workspace)]));
  }
  if(key==='monitoring'){
    html+=table('Monitor health',['Monitor','Workspace','Status','Failures','Last check','Manage'],data.monitors.filter(match).map(m=>[
      entity(m.name,m.kind.toUpperCase()),source(m.workspace),m.paused?pill('Paused','paused'):pill(m.state,m.state==='operational'?'operational':m.state==='down'?'down':'pending'),
      m.failures,when(m.checked),visit(m.workspace)]));
    html+=table('Latest 50 deliveries',['Workspace','Event','State','Attempts','Created'],data.deliveries.filter(match).map(d=>[
      source(d.workspace),esc(d.event),pill(d.state,d.state==='delivered'?'operational':d.state==='failed'?'down':'pending'),d.attempts,when(d.created)]));
  }
  if(overview||key==='audit'){
    html+=table(overview?'Recent admin activity':'Latest 100 admin events',['When','Actor','Action','Target','Details'],
      data.audit.filter(match).slice(0,overview?5:100).map(a=>[when(a.created),esc(a.handle||'Former admin'),esc(a.action),esc(a.target),esc(a.detail)]));
  }
  $('results').innerHTML=html;
}
async function refresh(){
  const n=++revision;
  $('error').hidden=true;
  try{
    const snapshot=await request();
    if(n!==revision)return;
    data=snapshot;
    clearTimeout(expiry);
    expiry=setTimeout(()=>location.replace('/app?admin-login'),data.until-data.now);
    render();
  }catch(error){
    data=null;
    $('results').replaceChildren();
    $('error').textContent=error.message;
    $('error').hidden=false;
  }
}
function promptAction(kind,target){
  const w=data.workspaces.find(item=>item.slug===target);
  const u=data.users.find(item=>item.id===target);
  const number=(key,label,value,max)=>'<label>'+label+'<input type="number" name="'+key+'" required min="0" max="'+max+'" value="'+Number(value)+'"></label>';
  const flag=(key,label,checked)=>'<label class="checkbox"><input type="checkbox" name="'+key+'" '+(checked?'checked':'')+'>'+label+'</label>';
  let heading,body,submit;
  if(kind==='policy'){
    heading=w.name+' settings';
    body='<p class="hint">Limits apply to new resources. Existing checks and deliveries continue.</p>'+
      number('monitors','Monitors · max 100',w.monitor_limit,100)+number('servers','Servers · max 100',w.server_limit,100)+
      number('hooks','Webhooks · max 25',w.hook_limit,25)+flag('agentSignup','Allow new agents',w.agent_signup)+
      flag('webhookSignup','Allow new webhooks',w.webhook_signup);
    submit='Save settings';
  }else if(kind==='grant-admin'||kind==='revoke-admin'){
    const grant=kind==='grant-admin';
    submit=grant?'Grant God Mode':'Revoke God Mode';
    heading=submit+' · @'+u.handle;
    body='<p>'+(grant?
      'This user will be able to enter and change every workspace and manage user accounts after signing in again. Only the owner can grant or revoke God Mode.':
      'This ends all admin visits and removes platform access immediately. The user keeps their regular workspace access.')+'</p>'+
      '<p class="hint">This change will appear in the audit log.</p>';
  }else if(kind==='capacity'){
    heading='Pilot account limit';
    body=number('value','Maximum accounts',data.settings.capacity,10000)+'<p class="hint">Set zero to pause signups. Existing users keep access.</p>';
    submit='Save limit';
  }else{
    submit={suspend:'Suspend',restore:'Restore',revoke:'Revoke sessions'}[kind];
    heading=submit+' · @'+u.handle;
    body='<p>'+({suspend:'End all dashboard sessions and block passkey sign-in. Monitoring and API keys stay active.',
      restore:'Allow this user to sign in again with their passkey.',revoke:'Sign out every device. This user can sign back in immediately.'})[kind]+'</p>';
  }
  $('dialog-title').textContent=heading;
  $('dialog-body').innerHTML='<form>'+body+'<p role="alert" class="error-message" hidden></p><div class="actions end">'+
    '<button type="button" class="button quiet">Cancel</button><button type="submit" class="button '+(['revoke','suspend','revoke-admin'].includes(kind)?'danger':'primary')+'">'+submit+'</button></div></form>';
  const form=dialog.querySelector('form');
  form.querySelector('[type=button]').onclick=()=>dialog.close();
  form.onsubmit=async event=>{
    event.preventDefault();
    const button=form.querySelector('[type=submit]');
    button.disabled=true;
    const payload={action:kind,target};
    for(const input of form.querySelectorAll('input')){
      payload[input.name]=input.type==='checkbox'?input.checked:input.type==='number'?input.valueAsNumber:input.value.trim();
    }
    try{
      await request(payload);
      dialog.close();
      await refresh();
    }catch(error){
      const message=form.querySelector('[role=alert]');
      message.textContent=error.message;
      message.hidden=false;
    }finally{button.disabled=false;}
  };
  dialog.showModal();
}
$('close').onclick=()=>dialog.close();
let entering=false;
$('results').onclick=async event=>{
  const button=event.target.closest('[data-kind]');
  if(!button||!data||entering)return;
  const {kind,target}=button.dataset;
  if(kind!=='enter')return promptAction(kind,target);
  entering=true;
  button.disabled=true;
  $('error').hidden=true;
  try{
    const {id}=await request({action:'enter',target});
    location.assign('/admin/workspace/'+id);
  }catch(error){
    entering=false;
    button.disabled=false;
    $('error').textContent=error.message;
    $('error').hidden=false;
  }
};
$('theme').onclick=()=>{
  const theme=document.documentElement.dataset.theme==='light'?'graphite':'light';
  document.documentElement.dataset.theme=theme;
  try{localStorage.setItem('overline.theme',theme);}catch{}
};
$('refresh').onclick=refresh;
$('search').oninput=render;
addEventListener('hashchange',()=>{$('search').value='';render();});
addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
setInterval(()=>{if(!document.hidden&&!dialog.open)void refresh();},30000);
void refresh();
