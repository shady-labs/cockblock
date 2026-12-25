import {createContext, useCallback, useContext, useEffect, useState, type ReactNode} from 'react';
import {useAccessChanges} from '../shared/access';
import type {AssistantActivity} from '../shared/contracts';
import type {Request} from '../shared/http';
import {useResource} from '../shared/useResource';
import {pendingPlans} from './connection';

export const approvalsHash = '#developers?approvals';
export type Feed = ReturnType<typeof useResource<AssistantActivity>>;
const Activity = createContext<Feed | null>(null);

export function useActivity() {
  const feed = useContext(Activity);
  if (!feed) throw new Error('Missing workspace activity');
  return feed;
}

// The newest page includes every pending plan for this issuer, even when
// the associated event has already moved to an older page.
export function ActivityFeed({api, demo, children}: {
  api: Request; demo: boolean; children: ReactNode;
}) {
  const load = useCallback((signal: AbortSignal) =>
    api<AssistantActivity>('/developers/activity','GET',undefined,signal), [api]);
  const feed = useResource(load, 0, demo ? undefined : 30000, true);
  useAccessChanges('keys', !demo, feed.refresh);
  useAccessChanges('proposals', !demo, feed.refresh);
  return <Activity.Provider value={feed}>{children}</Activity.Provider>;
}

export function usePending(feed: Feed) {
  const [, tick] = useState(0);
  const now = Date.now();
  const pending = feed.error ? [] : pendingPlans(feed.data?.plans ?? [], now);
  const next = Math.min(...pending.map(plan => plan.expires));
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const timer = setTimeout(() => tick(value => value + 1), Math.max(0, next - Date.now()));
    return () => clearTimeout(timer);
  }, [next]);
  return pending;
}

export function ApprovalLink() {
  const feed = useActivity();
  const count = usePending(feed).length;
  const label = count ? count + ' pending approval' + (count === 1 ? '' : 's') : '';
  return <>
    <span className="visually-hidden" role="status">{label}</span>
    {count > 0 && <a className="approval-link" href={approvalsHash} aria-label={label} title={label}
      onClick={event => {
        const list = document.getElementById('pending-approvals');
        if (list && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
          event.preventDefault();
          list.focus();
          list.scrollIntoView({block:'nearest'});
          feed.refresh();
        }
      }}>
      <span>Approvals</span> <strong>{count > 99 ? '99+' : count}</strong>
    </a>}
  </>;
}
