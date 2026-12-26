import type {UpdatePolicy} from '../shared/contracts';

const version = /^v(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/;
const timeOfDay = /^([01]\d|2[0-3]):[0-5]\d$/;

export function updatePolicy(data:FormData, installed?:string): Omit<UpdatePolicy,'checkId'> {
  const pin = String(data.get('pin') ?? '').trim();
  if (pin) {
    if (!version.test(pin)) throw new Error('Use a stable version such as v1.4.0.');
    if (!installed || !version.test(installed)) throw new Error('Wait for the machine to report its version before pinning.');
    const previous = installed.slice(1).split('.').map(Number);
    const parts = pin.slice(1).split('.').map(Number);
    const index = parts.findIndex((part,i) => part !== previous[i]);
    if (index !== -1 && parts[index] < previous[index]) throw new Error('Choose the installed version or a newer release.');
  }
  const from = String(data.get('from') ?? '');
  const until = String(data.get('until') ?? '');
  if ((from || until) && (!timeOfDay.test(from) || !timeOfDay.test(until) || from === until)) {
    throw new Error('Choose different start and end times, or clear both.');
  }
  if (from) {
    const minutes = (s:string) => Number(s.slice(0,2))*60 + Number(s.slice(-2));
    if ((minutes(until) - minutes(from) + 1440) % 1440 < 5) throw new Error('Allow at least five minutes for updates.');
  }
  return {automatic:data.has('automatic'), pin, windowUTC:from ? from+'-'+until : ''};
}
