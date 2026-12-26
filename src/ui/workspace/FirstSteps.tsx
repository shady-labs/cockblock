import {createContext, useCallback, useContext} from 'react';
import type {Request} from '../shared/http';
import type {Server,List,WorkspaceLimits} from '../shared/contracts';
import {useResource} from '../shared/useResource';

export const SetupContext=createContext<{
  api:Request; name:string; skipped:boolean; skip():void; backup():void; server():void; page():void;
}|null>(null);

function Limits({api}:{api:Request}){
  const load=useCallback((signal:AbortSignal)=>api<WorkspaceLimits>('/workspace','GET',undefined,signal),[api]);
  const {data,error,refresh}=useResource(load,0);
  if(error) return <p>Workspace limits unavailable. <button className="button secondary compact" onClick={refresh}>Retry</button></p>;
  return data && typeof data.monitorLimit==='number' ? <p className="hint">Workspace limits · {data.monitorLimit} monitors · {data.serverLimit} servers · {data.hookLimit} webhooks</p> : null;
}

function ExistingHosts({api}:{api:Request}){
  const load=useCallback((signal:AbortSignal)=>api<List<Server>>('/servers','GET',undefined,signal),[api]);
  const {data,error}=useResource(load,0);
  if(error) return <p>Unable to check existing servers. <a href="#infrastructure">Review Infrastructure</a> before installing.</p>;
  if(!data?.items.length) return null;
  const count=data.items.filter(item=>item.history.length>0).length;
  return <a className="button secondary task-choice" href="#infrastructure">View Infrastructure
    <small>{count} of {data.items.length} servers have reported. Check existing installations here →</small></a>;
}

export function FirstSteps({start}:{start():void}){
  const flow=useContext(SetupContext);
  if(!flow || flow.skipped) return <section className="dev-tools">
    <h1 className="page-heading">Monitors</h1>
    <p className="hint">No monitors yet. Add a website, TCP port or scheduled job whenever you’re ready.</p>
    <div><button className="button primary" onClick={start}>New monitor</button></div>
  </section>;
  return <section className="first-steps dev-tools" aria-label="Choose your first task">
    <h1 className="page-heading">Welcome to {flow.name}</h1>
    <p>Check uptime from outside, or connect a server for CPU and memory. You can link them at any time.</p>
    <ExistingHosts api={flow.api}/>
    <div className="card card-body dev-tools">
      <h3>Monitor a website</h3>
      <p>Paste a public URL to start private uptime checks.</p>
      <div><button className="button primary" onClick={start}>Add website</button></div>
    </div>
    <button className="button secondary task-choice" onClick={flow.server}>Connect a machine <small>CPU, memory, disk and private checks →</small></button>
    <button className="button secondary task-choice" onClick={flow.page}>Share service status <small>Publish updates without a monitor →</small></button>
    <Limits api={flow.api}/>
    <div className="actions"><button className="button secondary compact" onClick={flow.backup}>Add backup passkey</button>
      <button className="button quiet compact" onClick={flow.skip}>Skip for now</button></div>
  </section>;
}
