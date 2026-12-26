import {useState, type ReactNode} from 'react';
import {ActionForm, CopyValue} from '../shared/components';
import type {Server} from '../shared/contracts';
import type {Request} from '../shared/http';
import {machinePrompt} from '../shared/machine';

export function MachineSetup({demo,children,remote,docker}:{demo:boolean;remote?:boolean;docker?:boolean;children:ReactNode}) {
  const [path,setPath]=useState<'assistant'|'manual'>();
  if (demo || docker) return <>{children}</>;
  return <>
    <p>Check for an existing server first. Run setup on the target machine. Signed stable updates install automatically. Change this in Agent updates.</p>
    <div className="actions">
      <button type="button" className="button secondary" aria-pressed={path==='assistant'} onClick={()=>setPath('assistant')}>Set up with AI</button>
      <button type="button" className="button secondary" aria-pressed={path==='manual'} onClick={()=>setPath('manual')}>Install manually</button>
    </div>
    {path==='assistant' && <div className="dev-tools">
      <p>Windows administrator, signed-in macOS user or Linux with Docker. Confirm the exact target with your assistant. For remote setup use a trusted session on the server. Create an account or sign in at <strong>overline-pilot.vercel.app</strong>.</p>
      <CopyValue label="Assistant prompt" value={remote?machinePrompt.replace('for me','for a remote cloud VM'):machinePrompt}/>
      <p className="hint">Monitoring continues after you close the assistant. No MCP connection is required. Keep the approval link and private code out of chat.</p>
      <a href="/docs#servers" target="_blank" rel="noreferrer">Setup and troubleshooting ↗</a>
    </div>}
    {path==='manual' && children}
  </>;
}

export function ServerProgress({server,api,refresh}:{server:Server;api:Request;refresh():void}) {
  const state=server.enrollmentState;
  if(state==='expired') return <details key={server.id} className="card card-body">
    <summary>Setup expired before registration · Review restart</summary>
    <ActionForm label="Clear expired setup" submit={async()=>{
      try {await api('/servers/'+encodeURIComponent(server.id)+'/recover','POST',{expectedName:server.name});}
      finally {refresh();}
    }}>
      <p>Clear only this unused enrollment for <strong>{server.name}</strong> ({server.id}). Then choose Add server and start a fresh installation. Already registered agents keep their identity.</p>
    </ActionForm>
  </details>;
  return <p className="hint" role="status">{state==='unclaimed'?'Waiting for registration. Finish setup on the intended host with the original installer.':
    state==='claimed' || state==='active'?'Registration confirmed. Waiting for the first report. Check the agent service on the intended host before retrying. Do not add another server.':
    state==='failed'?'Setup interrupted. Check the installer and this server’s service before retrying.':
    'Waiting for the agent’s first report. Check the installer before retrying.'}</p>;
}
