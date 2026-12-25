import type { Monitor } from '../shared/contracts';

export function targetIdentity(value:string, type:string) {
  if(type==='tcp') return value.trim().toLowerCase();
  try { return new URL(value.trim()).href; } catch { return value.trim(); }
}
export function safeTarget(value?:string) {
  if (!value) return '';
  try {
    const url=new URL(value.includes('://')?value:'https://'+value);
    return url.host+(url.pathname==='/'?'':url.pathname)+(url.search?'?…':'');
  } catch {return '';}
}
export function checkState(item:Monitor, now=Date.now()){
  if(item.paused) return 'paused';
  const last=item.checkedAt || item.createdAt;
  if(item.status!=='down' && (item.freshness==='stale' || (last && now-last>(item.intervalSeconds+90)*1000))) return 'stale';
  return item.checkedAt?item.status:'pending';
}
