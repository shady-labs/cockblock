import {useEffect, useRef, useState} from 'react';
import {time} from '../shared/components';
import {Input} from '../shared/controls';
import type {Coverage, Server} from '../shared/contracts';
import {errorMessage, type Request} from '../shared/http';
import {validEndpoint} from './connection';

interface EndpointProps {
  value:string;
  change?:(value:string)=>void;
  busy:boolean;
  pilot:boolean;
}

export function Endpoint({value,change,busy,pilot}:EndpointProps) {
  return <div className="coverage-plan">
    {change?<label>Public URL or host:port
      <Input required autoComplete="off" spellCheck={false} placeholder="https://api.example.com/health"
        maxLength={300} value={value} onChange={e=>change(e.target.value)} disabled={busy}/>
    </label>:<><small>UPTIME CHECK</small><strong dir="ltr">{value}</strong></>}
    {value&&!validEndpoint(value)&&<small role="alert">Use a clean public HTTP(S) URL or host:port. Remove credentials, queries, fragments and spaces.</small>}
    <p>After the first report, we’ll link a matching active private check or create one that runs every {pilot?'120':'60'}s.</p>
    <p className="hint">Use an endpoint you control. Existing alert rules may apply.</p>
  </div>;
}

export function CoverageResult({coverage}:{coverage:Coverage}) {
  if(coverage.state==='failed')return <p role="alert">Uptime setup needs attention. {coverage.error} Review the server’s linked monitors before retrying.</p>;
  if(coverage.state==='waiting')return <p role="status">Waiting for the server and uptime link…</p>;
  return <div role="status" className="coverage-plan">
    <strong>{coverage.created?'Uptime monitor created':'Existing monitor reused'} and linked</strong>
    {coverage.checkedAt?<p>Last check · {coverage.status || 'Recorded'} · {time(coverage.checkedAt)}</p>:
      <p>Waiting for the first uptime result…</p>}
    <a className="link-inline" href={'/app#monitors?monitor='+encodeURIComponent(coverage.monitorId!)}>View uptime check →</a>
  </div>;
}

export function AddCoverage({server,api,pilot,disabled,refresh,demo}:{
  server:Server; api:Request; pilot:boolean; disabled:boolean; refresh:()=>void; demo:boolean;
}){
  const [open,setOpen]=useState(false);
  const [endpoint,set]=useState('');
  const [busy,wait]=useState(false);
  const [error,fail]=useState('');
  const [done,finish]=useState('');
  const pending=useRef<AbortController|null>(null);
  useEffect(()=>()=>pending.current?.abort(),[api]);
  async function submit(){
    if(pending.current||disabled||!validEndpoint(endpoint))return;
    const controller=pending.current=new AbortController();
    wait(true);
    fail('');
    try{
      const result=await api<Coverage>('/links','POST',{serverId:server.id,expectedName:server.name,monitorTarget:endpoint},controller.signal);
      if(controller.signal.aborted)return;
      if(result?.state!=='linked'||!result.monitorId)throw new Error(result?.error||'Check linked monitors before retrying.');
      setOpen(false);
      set('');
      finish(result.created?'Uptime monitor created and linked.':'Existing monitor linked.');
      refresh();
    }catch(e){
      if(!controller.signal.aborted)fail(errorMessage(e));
    }finally{
      if(pending.current===controller){pending.current=null;wait(false);}
    }
  }
  return <>
    <button className="button secondary compact" aria-expanded={open} disabled={busy||disabled}
      onClick={()=>{setOpen(!open);set('');fail('');finish('');}}>{open?'Cancel uptime setup':'Add uptime coverage'}</button>
    {open&&<form className="coverage-add" onSubmit={e=>{e.preventDefault();void submit();}}>
      <strong>{demo?'Simulate uptime for ':'Add uptime for '}{server.name}</strong>
      <Endpoint value={endpoint} change={set} busy={busy} pilot={pilot}/>
      {error&&<p role="alert">{error}</p>}
      <button className="button primary compact" disabled={busy||disabled||!validEndpoint(endpoint)}>{busy?'Linking…':'Add & link'}</button>
    </form>}
    {done&&<span role="status">{done}</span>}
  </>;
}
