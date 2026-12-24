import type { RadarBucket, RadarItem } from '../shared/contracts';

export const ranges = [1, 7, 30, 90];
export const period = (days: number) => days === 0 ? 'Live' : days === 1 ? '24h' : days + 'd';
export const resolution = (days: number) => days === 0 ? 'Latest 24 checks' : days === 1 ? 'Hourly averages' :
  days === 7 ? '6-hour averages' : 'Daily averages';
export const slots = (days: number) => days === 7 ? 28 : days <= 1 ? 24 : days;
export const ms = (n?: number | null) => n == null ? '—' : n + ' ms';
export const percent = (passing: number, total: number) => passing === total ? '100%' :
  (Math.floor(10000 * passing / total) / 100).toFixed(2) + '%';

export function validBuckets(days: number, until?: number, buckets?: RadarBucket[]) {
  if (buckets === undefined) return true; // Older API
  return Number.isFinite(until) && Array.isArray(buckets) && buckets.length <= slots(days)
    && buckets.every(b => Number.isInteger(b.slot) && b.slot >= 0 && b.slot < slots(days)
      && Number.isInteger(b.total) && b.total > 0 && Number.isInteger(b.passing) && b.passing >= 0 && b.passing <= b.total
      && (b.latency === null || Number.isFinite(b.latency)) && ['operational','degraded','down'].includes(b.state));
}

export function historyPoints(item: RadarItem, days: number) {
  const count = slots(days);
  const samples = item.samples ?? [];
  const window = item.windows?.find(w => w.days === days);
  const bins = new Map(window?.buckets?.map(b => [b.slot,b]));
  const width = days * 86400000 / count;
  return Array.from({length:count}, (_,slot) => {
    if (!days) {
      const s = samples[samples.length - count + slot];
      return { start:s?.time, end:undefined, value:s && s.state !== 'pending' ?
        {...s, total:1, passing:Number(s.state !== 'down')} : undefined };
    }
    const start = window?.until == null ? undefined : window.until - (count - slot) * width;
    return { start, end:start === undefined ? undefined : start + width, value:bins.get(slot) };
  });
}
