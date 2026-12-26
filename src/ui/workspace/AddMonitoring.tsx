import {useState} from 'react';
import {CopyValue,Modal} from '../shared/components';
import {Textarea} from '../shared/controls';
import {machinePrompt} from '../shared/machine';
import {parseInventory,providers,type Provider} from './cloud';

type Start=(command:'new-monitor'|'add-server'|'add-cloud'|'add-docker',target?:string)=>void;

function CloudVM({start,demo}:{start:Start;demo:boolean}){
  const [provider,choose]=useState<Provider>('AWS');
  const [targets,show]=useState<string[]>([]);
  const [failure,fail]=useState('');
  const [selected,select]=useState('');
  const item=providers[provider];
  function load(raw:string){
    fail(''); select(''); show([]);
    try{ show(parseInventory(provider,raw)); }
    catch(e){ fail((e as Error).message); }
  }
  return <>
    <div className="actions">{(Object.keys(providers) as Provider[]).map(p=>
      <button key={p} className="button secondary compact" aria-pressed={provider===p}
        onClick={()=>{choose(p);show([]);fail('');select('');}}>{providers[p].label}</button>)}</div>
    <p>Use your existing remote session on the VM. Check the account and hostname before installing. No cloud keys needed.</p>
    <details key={provider}>
      <summary>Find a VM with {item.label}</summary>
      {demo?<button className="button secondary" onClick={()=>load(item.sample)}>Load sample inventory</button>:<>
        <p>Check your {item.scope}. In its signed-in shell, run this <a href={item.docs} target="_blank" rel="noreferrer">read-only command ↗</a>. It lists VM identifiers and locations{provider==='Azure'?' with resource groups':''}.</p>
        <CopyValue label="Inventory command" value={item.command}/>
        <p className="hint">Paste only its JSON output. This list stays in the browser until you close setup. Never paste credentials.</p>
        <label>VM inventory<Textarea rows={3} autoComplete="off" spellCheck={false} maxLength={250000}
          onChange={e=>{const raw=e.target.value;e.target.value='';load(raw);}} placeholder="Paste JSON here"/></label>
      </>}
      {failure && <p role="alert">{failure}</p>}
      {targets.length>0 && <label>Choose a VM<select value={selected} onChange={e=>select(e.target.value)}>
        <option value="">Select an instance</option>{targets.map(row=><option key={row}>{row}</option>)}</select></label>}
    </details>
    {selected && <p role="status">{selected}</p>}
    <button className="button primary" disabled={!!failure||!!targets.length&&!selected}
      onClick={()=>start('add-cloud',selected||item.label)}>Continue to server setup</button>
    {(!!failure||!!targets.length)&&<button className="button quiet" onClick={()=>{show([]);fail('');select('');}}>Clear list</button>}
  </>;
}

export default function AddMonitoring({start,close,demo}:{start:Start;close():void;demo:boolean}){
  const [step,set]=useState<'pick'|'cloud'|'ai'>('pick');
  return <Modal title="Add monitoring" close={close}>
    {step==='pick'?<>
      <p>What do you want to monitor?</p>
      <div className="target-list">
        <button onClick={()=>start('new-monitor')}>Website or API<small>Check a public URL, IP or port</small></button>
        <button onClick={()=>start('add-server')}>Server or VPS<small>CPU, memory, disk and private checks</small></button>
        <button onClick={()=>set('cloud')}>Cloud VM<small>AWS, Google Cloud or Azure</small></button>
        <button onClick={()=>start('add-docker')}>Docker containers<small>Monitor containers on a host you manage</small></button>
        <button onClick={()=>set('ai')}>Set up with AI<small>Choose a target and review the plan</small></button>
      </div>
      <p className="hint">Want both? Connect the server first, then link a monitor. Already connected? Use Linked monitors in Infrastructure.</p>
    </>:<>
      <button className="button quiet compact" onClick={()=>set('pick')}>← All targets</button>
      {step==='cloud'? <CloudVM start={start} demo={demo}/> :
        demo?<p>Simulated setup only. In a real workspace an assistant can help you choose a server, website or project.</p>:<>
          <CopyValue label="Assistant prompt" value={machinePrompt}/>
          <p>Confirm the target and workspace before approving. For a remote server, use your existing secure session. Keep keys and approval codes out of chat.</p>
        </>}
    </>}
  </Modal>;
}
