import {useCallback, useEffect, useRef, useState} from 'react';
import {Loading, Pill, Table, time} from '../shared/components';
import type {ConnectionRequest, DeveloperKey} from '../shared/contracts';
import {Input} from '../shared/controls';
import {HttpError, type Request} from '../shared/http';
import {useResource} from '../shared/useResource';
import {checkGrant, validID} from './connection';

export function Connections({keys,revoke}: {keys:DeveloperKey[]; revoke(key:DeveloperKey):void}) {
  const [history,showHistory]=useState(false);
  const now=Date.now();
  const clients=keys.filter(k=>k.client==='cli'||k.client==='mcp');
  const active=(k:DeveloperKey)=>!k.revoked&&k.expires>now;
  return <>
    <p className="hint">Run <code>downbad login</code> for the CLI or <code>downbad login --mcp</code> for an assistant. Open the link from your own terminal.</p>
    {clients.some(k=>!active(k)) && <button className="button compact quiet" aria-pressed={history}
      onClick={()=>showHistory(!history)}>{history?'Active only':'Show inactive clients'}</button>}
    <Table title="Connected clients"  columns={['Client','Permissions','Last used','Expires','Access']}
      rows={clients.filter(k=>history||active(k)).map(k=>({id:k.id,cells:[
        <><strong>{k.client?.toUpperCase()}</strong><small>{k.name} · #{k.id.slice(0,8)}</small></>,
        <div className="dev-scopes">{k.scopes.map(scope=><code key={scope}>{scope}</code>)}</div>,
        time(k.lastUsed),time(k.expires),
        k.revoked || k.expires<=Date.now() ? <Pill state="paused">{k.revoked?'Revoked':'Expired'}</Pill> :
          <button className="button danger compact" onClick={()=>revoke(k)}>Revoke</button>
      ]}))}/>
  </>;
}

export function Consent({api,workspace,id,complete}: {api:Request; workspace:string; id:string; complete(message:string, machine:boolean):void}) {
  const path = '/developers/requests/'+id;
  const load = useCallback(async (signal:AbortSignal)=>{
    if (!validID(id)) throw new Error('Invalid link.');
    return checkGrant(await api<ConnectionRequest>(path,'GET',undefined,signal),id,workspace);
  },[api,id,path,workspace]);
  const {data,error,refresh:retry} = useResource(load,0);
  const [expired,setExpired] = useState(false);
  const [busy,setBusy] = useState(false);
  const [failure,setFailure] = useState('');
  const code = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  useEffect(()=>{
    if (!data) return;
    const timer=setTimeout(()=>setExpired(true), Math.max(0,data.expires-Date.now()));
    return ()=>clearTimeout(timer);
  },[data]);

  async function decide(decision:'approve'|'deny') {
    if (pending.current || !data) return;
    if (data.expires<=Date.now()) { setExpired(true); return; }
    const value = decision==='approve' ? code.current?.value.toUpperCase() : '';
    if (code.current) code.current.value='';
    pending.current=true;
    setBusy(true);
    setFailure('');
    try {
      await api(path,'POST',{decision,workspace,code:value});
      complete(decision==='deny' ? 'Request denied.' : 'Approved. Return to your terminal to finish connecting.', decision==='approve' && data.client==='machine');
    } catch (err) {
      if (err instanceof HttpError && err.status===410) setExpired(true);
      else if (err instanceof HttpError && err.status===400) setFailure('Check your terminal code. Five incorrect entries deny the request.');
      else setFailure('Could not confirm the decision. Check your terminal and connected clients before retrying.');
    } finally {
      pending.current=false;
      setBusy(false);
    }
  }
  if (error || expired) return <p role="alert">This link expired or is unavailable. Start login again in your terminal.
    {error && <button className="button compact" onClick={retry}>Retry</button>}</p>;
  if (!data) return <Loading inline label="Checking connection request…"/>;
  if (data.client==='machine' && data.monitorTarget) return <a className="button primary" href={'/connect#request='+id}>Review server and uptime check</a>;
  const elevated=data.scopes.filter(s=>!s.endsWith(':read'));
  return <section className="card card-body dev-tools">
    {data.client==='machine' ? <>
      <h2>Connect {data.name} to {workspace}?</h2>
      <p>{data.platform==='darwin'?'macOS':data.platform==='windows'?'Windows':'Linux'} · {data.environment} · Request expires {time(data.expires)}</p>
      <p>Approve one installation. The agent will send CPU, memory, disk, network and system details to this private workspace until you remove the server in Infrastructure.</p>
      <p>New agents install signed stable updates automatically. Change this in Infrastructure → Agent updates.</p>
      <p>This gives the installer no workspace read access or MCP key. Check the machine name and use only the code from your own terminal.</p>
    </> : <>
    <h2>Connect {data.client.toUpperCase()} to {workspace}?</h2>
    <p>Environment <strong>{data.environment}</strong> · Access for {data.grantMinutes} minutes · Request expires {time(data.expires)}</p>
    <div className="dev-grant">Read access<div className="dev-scopes">{data.scopes.filter(s=>s.endsWith(':read')).map(s=><code key={s}>{s}</code>)}</div></div>
    {elevated.length>0 && <div className="dev-grant"><Pill state="attention">Additional permissions</Pill>
      <div className="dev-scopes">{elevated.map(s=><code key={s}>{s}</code>)}</div>
      <p>{elevated.includes('changes:propose')?'Review and approve each proposed change separately.':'This client can make changes directly with these permissions.'}</p></div>}
    </>}
    <p>Use the workspace selector to switch before approving. Deny this request if you didn’t start it. Never enter a code sent by another person or an assistant.</p>
    <form onSubmit={event=>{event.preventDefault(); void decide('approve');}}>
      <label>8-character code from your terminal<Input ref={code} required pattern="[A-Fa-f0-9]{8}" maxLength={8}
        type="password" autoComplete="one-time-code" spellCheck={false} disabled={busy}/></label>
      {failure && <p role="alert">{failure}</p>}
      <div className="actions">
        <button className="button primary" disabled={busy}>{data.client==='machine'?'Approve installation':'Approve connection'}</button>
        <button className="button secondary" type="button" disabled={busy} onClick={()=>void decide('deny')}>Deny</button>
      </div>
    </form>
  </section>;
}
