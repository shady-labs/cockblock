import {useCallback, useEffect, useRef, useState} from 'react';
import {AccessState, announceChange, useAccess} from '../shared/access';
import {Brand, Loading, time} from '../shared/components';
import type {Account, ConnectionRequest, List, Server} from '../shared/contracts';
import {Dropdown, Input, Option} from '../shared/controls';
import {HttpError, machineProof, type Request} from '../shared/http';
import {ThemeButton} from '../shared/preferences';
import {useResource} from '../shared/useResource';
import {CoverageResult, Endpoint} from './Coverage';
import {validEndpoint, checkEnrollment, enrollmentID, validID} from './connection';

const progress = {
  approved:'Approved. Waiting for your installer…',
  installing:'Registering your machine…',
  claimed:'Starting the monitoring service…',
  running:'Service running. Waiting for the first report…',
};

// A failed installer can have a different request ID from the original agent.
// Only select an unambiguous matching server in the current workspace.
function FindServer({api,name}:{api:Request;name:string}) {
  const load=useCallback(async(signal:AbortSignal)=>{
    const result=await api<List<Server>>('/app/api/servers','GET',undefined,signal);
    const matches=result.items.filter(item=>item.name.toLowerCase()===name.toLowerCase()&&validID(item.id));
    return matches.length===1?matches[0]:null;
  },[api,name]);
  const {data}=useResource(load,0);
  return <a className="button secondary" href={data?'/app#infrastructure?server='+data.id:'/app#infrastructure'}>
    {data?'View existing server · '+data.name:'View infrastructure'}
  </a>;
}

export default function Connect({account, request}:{account:Account; request:Request}) {
  const [id,setID] = useState(()=>enrollmentID(location.hash));
  useEffect(()=>{
    function follow() { setID(enrollmentID(location.hash)); }
    window.addEventListener('hashchange',follow);
    return ()=>window.removeEventListener('hashchange',follow);
  },[]);
  return <main className="machine-connect">
    <div className="auth-heading"><Brand/><ThemeButton/></div>
    <section className="card card-body">
      {id ? <Review key={id} id={id} account={account} request={request}/> :
        <p role="alert">Invalid setup link. Open the complete link from your own installer.</p>}
    </section>
  </main>;
}

function Review({id,account,request}:{id:string;account:Account;request:Request}) {
  const workspace=account.workspace.slug;
  const {request:api,retire,message}=useAccess(undefined,workspace);
  const path='/app/api/developers/requests/'+id;
  const load=useCallback(async(signal:AbortSignal)=>{
    const data=await api<ConnectionRequest>(path,'GET',undefined,signal);
    return checkEnrollment(data,id,workspace);
  },[api,id,path,workspace]);
  const {data,error,refresh,updatedAt}=useResource(load,0);
  const [decision,setDecision]=useState<'approve'|'deny'>();
  const [both,setBoth]=useState(false);
  const [custom,setCustom]=useState('');
  const target=data?.monitorTarget??(both?custom:'');
  const combined=!!data?.monitorTarget||both;
  const [manual,setManual]=useState(false);
  const [busy,setBusy]=useState(false);
  const [failure,setFailure]=useState('');
  const [expired,setExpired]=useState(false);
  const code=useRef<HTMLInputElement>(null);
  const pending=useRef<AbortController|null>(null);
  const stage=data?.stage ?? (decision==='approve'?'approved':undefined);
  const automatic=data?.port!==undefined && !manual;
  useEffect(()=>()=>pending.current?.abort(),[]);
  useEffect(()=>{
    if (!data || stage==='reported' || stage==='failed' || decision==='deny') return;
    const timer=setTimeout(()=>setExpired(true),Math.max(0,data.expires-Date.now()));
    return ()=>clearTimeout(timer);
  },[data,stage,decision]);
  const waitingForCheck=stage==='reported' && !!data?.monitorTarget && !!data.coverage &&
    (data.coverage.state==='waiting'||(data.coverage.state==='linked'&&!data.coverage.checkedAt));
  useEffect(()=>{
    if (!stage || (stage==='reported' && (!waitingForCheck || Date.now()>=(data?.expires??0))) || stage==='failed' || expired || error || message!==undefined) return;
    const timer=setTimeout(refresh,waitingForCheck?5000:2000);
    return ()=>clearTimeout(timer);
  },[stage,expired,error,message,refresh,updatedAt,waitingForCheck,data?.expires]);

  async function select(slug:string) {
    if (slug===workspace || pending.current || !retire()) return;
    try {
      await request('/app/auth/workspace/select','POST',{slug});
      announceChange('session');
    } catch { location.reload(); return; }
    location.reload();
  }
  async function decide(choice:'approve'|'deny') {
    if (!data || pending.current || stage || enrollmentID(location.hash)!==id) return;
    if(choice==='approve'&&combined&&!validEndpoint(target))return;
    if (data.expires<=Date.now()) { setExpired(true); return; }
    const {signal}=pending.current=new AbortController();
    const value=code.current?.value.toUpperCase();
    if (code.current) code.current.value='';
    setBusy(true);
    setFailure('');
    try {
      let verification:{code?:string;proof?:string}={};
      if (choice==='approve') {
        if (automatic) {
          try { verification={proof:await machineProof(id,data.port!,signal)}; }
          catch {
            setManual(true);
            setFailure('Couldn’t reach the local installer. Use your private code below or retry local access.');
            return;
          }
        } else verification={code:value};
      }
      if (enrollmentID(location.hash)!==id) return;
      await api(path,'POST',{decision:choice,workspace,...verification,...(choice==='approve'&&combined?{monitorTarget:target}:{})},signal);
      setDecision(choice);
    } catch (err) {
      if (err instanceof HttpError && err.status===410) setExpired(true);
      else if(err instanceof HttpError && err.status===409 && combined){
        setFailure('Unable to approve this combination. Review the server and existing checks for this endpoint. Check workspace limits and look for paused, public or duplicate monitors.');
      } else if(err instanceof HttpError && err.status===400 && combined){
        setFailure('Check the public endpoint and your verification. Five incorrect codes deny the request.');
      } else if (err instanceof HttpError && err.status===400) {
        setManual(true);
        setFailure('Verification failed. Check your private code. Five incorrect attempts deny the request.');
      } else {
        setFailure('Couldn’t confirm your decision. Checking the request again.');
        refresh();
      }
    } finally {
      pending.current=null;
      setBusy(false);
    }
  }

  const destination=data?.serverId && validID(data.serverId) ? '/app#infrastructure?server='+data.serverId : '/app#infrastructure';
  const lastStage=stage && stage!=='failed' && stage!=='reported' ? progress[stage] : undefined;
  if (message!==undefined) return <AccessState message={message}/>;
  if (decision==='deny') return <><h1>Installation denied.</h1><a href="/app">Return to dashboard</a></>;
  if (expired || error) return <>
    <h1>{expired?'Setup expired.':'Setup unavailable.'}</h1>
    {lastStage && <p>Last update · {lastStage}</p>}
    <p role="alert">{stage ? 'Check this machine in Infrastructure. Restart setup only if the registration expired before it was claimed.' :
      'Check Infrastructure in the selected workspace before retrying on the intended host. An existing URL check alone does not confirm installation.'}</p>
    <div className="actions">{data?.name && !data.serverId ? <FindServer api={api} name={data.name}/> :
      <a className="button secondary" href={destination}>View infrastructure</a>}
      {!expired && <button className="button quiet" onClick={refresh}>Retry</button>}</div>
  </>;
  if (!data) return <Loading inline label="Checking machine request…"/>;
  if (stage==='failed') return <>
    <h1>Setup failed.</h1>
    <p>Registration did not finish for <strong>{data.name}</strong> in {account.workspace.name}.</p>
    <p role="alert">Check for an existing server with this machine name in Infrastructure. If registered, check its service and keep the existing history.</p>
    {data.name && <FindServer api={api} name={data.name}/>}
  </>;
  if (stage==='reported') return <>
    <small>FIRST REPORT RECEIVED</small>
    <h1>Your machine is monitored.</h1>
    <p role="status"><strong>{data.name}</strong> sent its first report to {account.workspace.name}. The agent runs in the background. You can close the browser and assistant.</p>
    <div className="actions"><a className="button primary" href={destination}>View server</a></div>
    {data.monitorTarget ? <>
      <strong dir="ltr">{data.monitorTarget}</strong>
      {data.coverage?<CoverageResult coverage={data.coverage}/>:<p role="alert">Uptime setup unconfirmed. Review linked monitors on the server.</p>}
    </> : <div className="setup-next">
      <strong>Want to check uptime too?</strong>
      <p>Infrastructure tracks server health. Link an existing check from the server, or add a URL or port to test availability from outside.</p>
      <a className="button secondary" href={'/app#monitors?new=1&server='+data.serverId}>Add uptime check</a>
    </div>}
    {!data.monitorTarget && <aside>
      <p>Optional · Let an assistant read selected workspace data through MCP.</p>
      <div className="actions"><a className="button secondary" href="/app#developers?mcp">Connect AI assistant</a>
        <a className="button quiet" href={'/app#infrastructure?server='+data.serverId}>Skip</a></div>
    </aside>}
  </>;
  if (stage) return <>
    <small>{account.workspace.name} / {data.name}</small>
    <h1>Connecting your machine…</h1>
    <Loading inline label={progress[stage]}/>
    {target && <p>Uptime setup for <strong dir="ltr">{target}</strong> will start after the first report.</p>}
    <p>Keep the installer open until the first report arrives. If interrupted, check the existing server before starting again.</p>
    <a href={destination}>Check Infrastructure</a>
  </>;
  return <>
    <small>MACHINE SETUP · Expires {time(data.expires)}</small>
    <h1>Connect {data.name}?</h1>
    <p>Check the hostname on the server you’re setting up.</p>
    <div className="machine-details">
      <div>Machine<strong>{data.name}</strong>{data.platform==='darwin'?'macOS':data.platform==='windows'?'Windows':'Linux'}</div>
      <div>Workspace<Dropdown aria-label="Workspace" value={workspace} disabled={busy} onValueChange={select}>
        {account.workspaces.map(item=><Option key={item.slug} value={item.slug}>{item.name} · {item.slug}</Option>)}
      </Dropdown></div>
    </div>
    <p>The agent privately reports CPU, memory, disk, network and system details. Signed updates install automatically.</p>
    <p>Only approve your own request. No AI or MCP access.</p>
    <form onSubmit={event=>{event.preventDefault(); void decide('approve');}}>
      {!data.monitorTarget && <div className="coverage-options" role="group" aria-label="Monitoring coverage">
        <button className="button secondary compact" type="button" disabled={busy} aria-pressed={!both} onClick={()=>{setBoth(false);setFailure('');}}>Server only</button>
        <button className="button secondary compact" type="button" disabled={busy} aria-pressed={both} onClick={()=>{setBoth(true);setFailure('');}}>Both</button>
        <span className="hint">{both?'Includes uptime':'Choose Both to include uptime'}</span>
      </div>}
      {combined && <Endpoint value={target} change={data.monitorTarget?undefined:setCustom} busy={busy} pilot={!!account.workspace.pilot}/>}
      {failure && <p role="alert">{failure}</p>}
      {automatic ? <p className="hint">Your browser may request local network access to verify this machine. You can use a code instead.</p> : <>
        <label>8-character code<Input ref={code} type="password" pattern="[A-Fa-f0-9]{8}" maxLength={8}
          required autoComplete="off" spellCheck={false} disabled={busy}/></label>
        <p className="hint">Use only the code from your installer. Keep it private.</p>
      </>}
      <div className="actions">
        <button className="button primary" disabled={busy||(combined&&!validEndpoint(target))}>{busy?'Please wait…':combined?'Connect & monitor':'Connect machine'}</button>
        <button type="button" className="button secondary" disabled={busy} onClick={()=>void decide('deny')}>Deny</button>
        {data.port!==undefined && <button type="button" className="button quiet compact" disabled={busy}
          onClick={()=>{setManual(!manual);setFailure('');}}>{automatic?'Use a code':'Use local access'}</button>}
      </div>
    </form>
  </>;
}
