import {announceChange,useAccessChanges} from '../shared/access';
import {useCallback, useEffect, useState} from 'react';
import {ActionForm, CopyValue, Heading, Loading, Modal, Pill, Table, field, time} from '../shared/components';
import type {DeveloperKey, DeveloperOverview, IssuedKey} from '../shared/contracts';
import {Input} from '../shared/controls';
import {useResource} from '../shared/useResource';
import {Explorer, Guide, MCP, Snippet} from './DeveloperTools';
import type {FeatureProps} from './resources';

import {AssistantActivity} from './AssistantActivity';
import {Connections, Consent} from './Connections';
import {requestID} from './connection';
import {approvalsHash, useActivity} from './ActivityFeed';
import {CLI} from './CLI';


const sections = ['Automation','API keys', 'Connections', 'Assistant activity', 'MCP', 'CLI', 'Skills', 'Monitoring as code', 'API explorer', 'Deployments', 'Audit log'] as const;
type Section = typeof sections[number];
const groups = [
  {name:'Assistants', items:['MCP','Skills']},
  {name:'API & CLI', items:['Automation','API keys','CLI','Monitoring as code','API explorer','Deployments']},
  {name:'Connections', items:['Connections']},
  {name:'Activity', items:['Assistant activity','Audit log']},
] satisfies {name:string;items:Section[]}[];
const links: Record<Section,string> = {
  Automation:'#developers?automation',MCP:'#developers?mcp',Skills:'#developers?skills','API keys':'#developers?api',CLI:'#developers?cli',
  'Monitoring as code':'#developers?config','API explorer':'#developers?explorer',Deployments:'#developers?deployments',
  Connections:'#developers?connections','Assistant activity':approvalsHash,'Audit log':'#developers?audit'
};
function currentTab():Section {
  return sections.find(name=>links[name]===location.hash)??'MCP';
}
type Dialog = {kind:'issue'} | {kind:'issued'; token:string} | {kind:'revoke'; key:DeveloperKey} | {kind:'deployment'};
const automation: [Section,string][]=[
  ['API keys','Give a script scoped access.'],
  ['CLI','Install and verify the command line.'],
  ['API explorer','Test a read request.'],
  ['Monitoring as code','Preview configuration changes.'],
  ['Deployments','Add a release marker to monitor history.'],
];
const resources = ['monitors','incidents','servers','alerts','status','deployments'];

function Permissions() {
  const [writes, setWrites] = useState(false);
  const [reads, setReads] = useState(['monitors']);
  return <>
    <div className="actions" role="group" aria-label="Read presets">
      <button type="button" className="button secondary compact" onClick={()=>{setReads(['monitors']);setWrites(false);}}>Monitor reports</button>
      <button type="button" className="button secondary compact" onClick={()=>{setReads(['servers']);setWrites(false);}}>Server health</button>
    </div>
    <fieldset className="dev-permissions"><legend>Read access</legend>
      {resources.map(value => <label key={value}><Input type="checkbox" name="scopes" value={value+':read'}
        checked={reads.includes(value)} onChange={event=>setReads(event.target.checked ? [...reads,value] : reads.filter(read=>read!==value))}/>{value}:read</label>)}
    </fieldset>
    <label className="dev-check"><Input type="checkbox" checked={writes}
      onChange={event => setWrites(event.target.checked)}/>Grant additional REST write permissions</label>
    {writes && <fieldset className="dev-permissions"><legend>Allow creation and updates</legend>
      {resources.filter(value => value !== 'servers').map(value =>
        <label key={value}><Input type="checkbox" name="scopes" value={value+':write'}/>{value}:write</label>)}
    </fieldset>}
  </>;
}

function Keys({data, revoke}: {data: DeveloperOverview; revoke(key:DeveloperKey):void}) {
  const now = Date.now();
  const active = data.keys.filter(key => !key.revoked && key.expires > now).length;
  return <>
    <p className="hint">Active credentials · {active} / 25</p>
    <Table title="Workspace keys" columns={['Key','Permissions','Last used','Expires','Access']} rows={data.keys.map(key => ({
      id:key.id, cells:[
        <><strong>{key.name}</strong><small>#{key.id.slice(0,8)} · {time(key.created)}</small></>,
        <div className="dev-scopes">{key.scopes.map(scope => <code key={scope}>{scope}</code>)}</div>,
        time(key.lastUsed), time(key.expires),
        key.revoked ? <Pill state="paused">Revoked</Pill> : key.expires <= now ? <Pill state="paused">Expired</Pill> :
        <button className="button danger compact" onClick={() => revoke(key)}>Revoke</button>,
      ]
    }))}/>
    <p className="hint">Use a separate key per integration. Each key is limited to 120 requests per minute.</p>
  </>;
}

export default function Developers({api,demo,revision,workspace}:FeatureProps) {
  const activity = useActivity();
  const [request,setRequest] = useState(()=>demo?'':requestID(location.hash));
  const [section,setSection] = useState<Section>(request?'Connections':currentTab());
  const [notice,setNotice] = useState('');
  const [dialog,setDialog] = useState<Dialog>();
  useEffect(()=>{
    function onHash(){
      const next=demo?'':requestID(location.hash);
      setNotice('');
      setRequest(next);
      setDialog(undefined);
      setSection(next?'Connections':currentTab());
    }
    window.addEventListener('hashchange',onHash);
    return ()=>window.removeEventListener('hashchange',onHash);
  },[demo]);
  function chooseSection(next:Section) {
    history.replaceState(null,'',links[next]);
    setSection(next);
  }
  const active=groups.find(group=>(group.items as Section[]).includes(section))!;
  const close = () => setDialog(undefined);
  const load = useCallback((signal:AbortSignal) => api<DeveloperOverview>('/developers','GET',undefined,signal),[api]);
  const {data,error,refresh} = useResource(load,revision,30000,true);
  const [keyRevision, setKeyRevision] = useState(0);
  const resetKeys = useCallback(() => {
    setDialog(undefined);
    setKeyRevision(previous => previous + 1);
    refresh();
  }, [refresh]);
  useAccessChanges('keys', !demo, resetKeys);
  // Invalidate the explorer when polling picks up a revocation from another device.
  const access = keyRevision + ':' + (data?.keys.filter(k => !k.revoked && k.expires > Date.now()).map(k => k.id).sort().join(',') ?? '');
  if (request) return <>
    <Heading title="Review access" description="Only connect tools you started."/>
      <Consent key={request} api={api} workspace={workspace} id={request} complete={(message,machine)=>{
        if (requestID(location.hash)!==request) return;
        if (machine) { location.replace('#infrastructure'); return; }
        chooseSection('Connections');
        setRequest('');
        setNotice(message);
        refresh();
      }}/>
    <a href="#developers">Leave without approving</a>
  </>;
  return <>
    <Heading title="Integrations" description="Connect tools and review workspace access."/>
    <div className="dev-tabs intent-tabs" role="group" aria-label="Integrations">
      {groups.map(group=><button className="button compact" key={group.name} aria-pressed={active===group}
        onClick={()=>chooseSection(group.items[0])}>{group.name}</button>)}
    </div>
    {active.name==='Activity' && <div className="actions integration-actions" role="group" aria-label={active.name}>
      {active.items.map(item=><button className="button compact quiet" key={item} aria-pressed={section===item}
        onClick={()=>chooseSection(item)}>{item}</button>)}
    </div>}
    {section==='Automation' && <div className="dev-grid automation">
      {automation.map(([name,hint])=><button key={name} className="button secondary task-choice" aria-label={name}
        onClick={()=>chooseSection(name)}>{name}<small>{hint}</small></button>)}
      <a className="button secondary task-choice" href="#alerts">Webhooks ↗<small>Manage notifications in Alerts.</small></a>
    </div>}
    {active.name==='API & CLI' && section!=='Automation' &&
      <button className="button compact quiet" onClick={()=>chooseSection('Automation')}>← All automation tools</button>}
    {section==='Skills' && <button className="button compact quiet" onClick={()=>chooseSection('MCP')}>← Assistants</button>}
    {section==='API keys' && <div className="actions">
      <button className="button primary" onClick={()=>setDialog({kind:'issue'})}>Create API key</button>
      <p className="hint">For scripts and automation. Revoke any key here.</p></div>}
    {keyRevision > 0 && <p role="status">Developer access changed. Check active keys before retrying.</p>}
    {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
    {!data && !error && ['API keys','Connections','Deployments','Audit log'].includes(section) && <Loading inline label="Loading developer tools…"/>}
    {section==='Connections' && <>
      {notice && <p role="status">{notice}</p>}
      <p className="hint">Workspace · {workspace}</p>
      <button className="button compact secondary" onClick={refresh}>Refresh clients</button>
      {data && <Connections keys={data.keys} revoke={key=>setDialog({kind:'revoke',key})}/>}
    </>}
    {section==='Assistant activity' && <AssistantActivity api={api} workspace={workspace} revision={revision}/>}
    {data && section==='API keys' && <Keys data={data} revoke={key => setDialog({kind:'revoke',key})}/>}
    {data && section==='Audit log' && <>
      <div className="actions"><span className="hint">Most recent 100 events</span>
        <button className="button compact secondary" onClick={refresh}>Refresh</button></div>
      <Table title="API activity" columns={['Time','Key','Action']} rows={data.audit.map((entry,index) =>
        ({id:entry.keyId+':'+index,cells:[time(entry.created),<>{entry.name}<small>#{entry.keyId.slice(0,8)}</small></>,entry.action]}))}/>
    </>}
    {data && section==='Deployments' && <>
      <div className="actions"><button className="button secondary" onClick={() => setDialog({kind:'deployment'})}>Record deployment</button>
        <a href="/docs#deployments">CLI guide ↗</a></div>
      <Table title="Workspace deployments" columns={['Time','Environment','Commit']} rows={data.deployments.map(event =>
        ({id:event.id,cells:[time(event.created),event.environment,<code>{event.commit}</code>]}))}/>
      <p className="hint">Monitor history marks deployments across the workspace. The latest 500 events are retained.</p>
      <Snippet code="downbad deployments record --environment production --commit $(git rev-parse HEAD)"/>
    </>}
    {section==='MCP' && <>
      <MCP key={access} api={api} demo={demo}/>
      <details className="skill-disclosure"><summary>Optional skills</summary>
        <p>Skills give your assistant instructions without granting workspace access.</p>
        <button className="button secondary compact" onClick={()=>chooseSection('Skills')}>Browse skills →</button>
      </details>
    </>}
    {section==='API explorer' && <Explorer key={access} api={api} demo={demo}/>}
    {section==='CLI' && <CLI demo={demo}/>}
    {(section==='Skills' || section==='Monitoring as code') && <Guide section={section}/>}
    {dialog?.kind==='issue' && <Modal close={close} title="Create API key">
      <ActionForm close={close} label="Create key" submit={async form => {
        const scopes = form.getAll('scopes');
        if (!scopes.length) throw new Error('Choose at least one permission.');
        const issued = await api<IssuedKey>('/developers','POST',{
          name:field(form,'name').trim(), scopes, expiresInDays:Number(field(form,'expires'))
        });
        chooseSection('API keys');
        setDialog({kind:'issued',token:issued.token});
        refresh();
      }}>
        <div className="two-fields">
          <label>Key name<Input name="name" maxLength={64} required placeholder="Weekly report"/></label>
          <label>Expires in days<Input name="expires" type="number" min={1} max={365} defaultValue={30} required/></label>
        </div>
        <Permissions/>
        <p className="hint">Every key can read the workspace identity. Grant only the access this tool needs.</p>
      </ActionForm>
    </Modal>}
    {dialog?.kind==='issued' && <Modal close={close} title={demo ? 'Demo key' : 'Save your key now'}>
      <p>{demo ? 'This example cannot access a real workspace.' : 'Shown once. Save it in your secret manager. Never paste it into chat.'}</p>
      <CopyValue label="API key" value={dialog.token}/>
      <div className="actions end"><button className="button primary" onClick={close}>Done</button></div>
    </Modal>}
    {dialog?.kind==='revoke' && <Modal close={close} title="Revoke API key?">
      <ActionForm close={close} label="Revoke key" submit={async () => {
        await api('/developers/'+encodeURIComponent(dialog.key.id),'DELETE');
        activity.refresh();
        if (!demo) announceChange('keys');
        resetKeys();
      }}><p>Anything using <strong>{dialog.key.name} (#{dialog.key.id.slice(0,8)})</strong> will lose access immediately.</p></ActionForm>
    </Modal>}
    {dialog?.kind==='deployment' && <Modal close={close} title="Record deployment">
      <ActionForm close={close} label="Record deployment" submit={async form => {
        await api('/deployments','POST',{environment:field(form,'environment'),commit:field(form,'commit')});
        close(); refresh();
      }}>
        <label>Environment<Input name="environment" defaultValue="production" required maxLength={64}/></label>
        <label>Commit hash<Input name="commit" required pattern="[0-9a-fA-F]{6,64}" placeholder="e.g. 8fe9061"/></label>
        <p className="hint">This adds a timestamp to workspace graphs. It won’t deploy any code.</p>
      </ActionForm>
    </Modal>}
  </>;
}
