import {useCallback, useRef, useState} from 'react';
import {Loading, Modal, Pill, Table, time} from '../shared/components';
import type {AssistantActivity as History, AssistantPlan} from '../shared/contracts';
import {HttpError, type Request} from '../shared/http';
import {useResource} from '../shared/useResource';
import {validID} from './connection';

type Props={api:Request;workspace:string;revision:number};

function ActivityPage({api,workspace,revision,cursor,move}:Props & {cursor:string;move(cursor:string):void}) {
  const load = useCallback((signal:AbortSignal)=>api<History>('/developers/activity'+
    (cursor?'?cursor='+encodeURIComponent(cursor):''),'GET',undefined,signal),[api,cursor]);
  const {data,error,refresh,updatedAt}=useResource(load,revision,30000,true);
  const [plan,setPlan]=useState<AssistantPlan>();
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [locked,setLocked]=useState<number>();
  const pending=useRef(false);
  function close() { if (!pending.current) setPlan(undefined); }
  async function decide(decision:'approve'|'cancel') {
    if (!plan || pending.current || !validID(plan.id) || !plan.digest || locked===updatedAt ||
        (decision==='approve' && !data?.writesEnabled)) return;
    if (!(plan.expires>Date.now())) {
      setNotice('This proposal expired. Request a new plan.');
      setPlan(undefined);
      refresh();
      return;
    }
    pending.current=true;
    setBusy(true);
    try {
      const result=await api<{state:string}>('/developers/plans/'+plan.id,'POST',{decision,workspace,digest:plan.digest});
      setNotice('Proposal '+result.state+'.');
    } catch (err) {
      setNotice(err instanceof HttpError && err.status===409
        ? 'The proposal changed or is no longer pending. Ask for a fresh plan.'
        : 'Could not confirm the result. Check the activity log before retrying.');
    } finally {
      pending.current=false;
      setLocked(updatedAt);
      setBusy(false);
      setPlan(undefined);
      refresh();
    }
  }
  if (error) return <p role="alert">Activity unavailable. <button onClick={refresh}>Retry</button></p>;
  if (!data) return <Loading inline label="Loading assistant activity…"/>;
  const plans=data.plans??[];
  const review=(item:AssistantPlan)=><button className="button compact secondary" disabled={locked===updatedAt}
    onClick={()=>setPlan(item)}>{item.state==='pending'?'Review':'View'} plan</button>;
  return <>
    <div className="actions">
      <Pill state={data.writesEnabled?'attention':'paused'}>{data.writesEnabled?'Approval required':'Changes disabled'}</Pill>
      <span className="hint">Workspace · {workspace}</span>
      <button className="button compact secondary" onClick={refresh}>Refresh</button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {plans.some(p=>p.state==='pending') && <Table title="Pending proposals" columns={['Action','Resource','Expires','Decision']}
      rows={plans.filter(p=>p.state==='pending').map(p=>({id:p.id,cells:[p.action,p.target,time(p.expires),review(p)]}))}/>}
    <Table title="Assistant activity" columns={['Time','Client','Tool','Decision','Outcome','Change']}
      rows={(data.events??[]).map(item=>{
        const linked=plans.find(p=>p.id===item.planId);
        return {id:item.id,cells:[<>{time(item.created)}<details><summary>#{item.id.slice(0,8)}</summary><small>{item.id}</small></details></>,
          <>{item.client}<small>{item.actor}</small></>,item.tool,item.decision,item.outcome,
          linked ? review(linked) : item.planId ? 'Plan unavailable' : '—']};
      })}/>
    <div className="actions">
      {cursor && <button className="button compact" onClick={()=>move('')}>Newest</button>}
      {data.nextCursor && <button className="button compact" onClick={()=>move(data.nextCursor)}>Older events</button>}
    </div>
    {plan && <Modal close={close} title="Review proposal">
      <div className="dev-tools">
        <strong>{workspace} · {plan.action}</strong>
        <div>Resource · <bdi>{plan.target}</bdi></div>
        <div>Visibility · <bdi>{plan.visibility}</bdi></div>
        <div>Current<pre className="dev-response">{plan.before || '—'}</pre></div>
        <div>Proposed<pre className="dev-response">{plan.after || '—'}</pre></div>
        <p>{plan.state} · Expires {time(plan.expires)}</p>
        {plan.state==='pending' && plan.expires>Date.now() && validID(plan.id) && plan.digest &&
          <div className="actions">
            <button className="button secondary" disabled={busy} onClick={()=>void decide('cancel')}>Cancel proposal</button>
            <button className="button primary" disabled={busy || !data.writesEnabled}
              onClick={()=>void decide('approve')}>Approve and apply</button>
          </div>}
      </div>
    </Modal>}
  </>;
}

export function AssistantActivity(props:Props) {
  const [cursor,move]=useState('');
  return <ActivityPage key={cursor} {...props} cursor={cursor} move={move}/>;
}
