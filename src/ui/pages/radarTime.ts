import type { RadarItem } from '../shared/contracts';

export const refreshSeconds = 10;

export function stateOf(item: RadarItem, now: number) {
  return !item.checked ? 'pending' : now - item.checked > (item.period * 2 + 60) * 1000 ? 'stale' : item.state;
}

export function timing(item: RadarItem, now: number) {
  if (!item.checked) return 'Awaiting first check';
  const age = Math.max(0, Math.floor((now - item.checked) / 1000));
  const elapsed = age < 3600 ? age + 's' : Math.floor(age / 3600) + 'h';
  const remaining = Math.ceil(((item.nextDue ?? item.checked + item.period * 1000) - now) / 1000);
  const next = stateOf(item, now) === 'stale' ? 'Delayed' : remaining > 0 ? 'Due in ' + remaining + 's' : 'Awaiting result';
  return 'Checked ' + elapsed + ' ago · ' + next;
}
