import type {AssistantPlan, ConnectionRequest} from '../shared/contracts';

export const validID = (id:string) => /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);

export function requestID(hash:string) {
  const prefix = '#developers?request=';
  if (!hash.startsWith(prefix)) return '';
  const id = hash.slice(prefix.length);
  return validID(id) ? id : 'invalid';
}

export function checkGrant(data:ConnectionRequest, id:string, workspace:string) {
  if (data?.client==='machine') {
    if (data.workspace!==workspace || data.id!==id || !data.environment || !Number.isFinite(data.expires) ||
        typeof data.name!=='string' || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/.test(data.name) ||
        !['linux','darwin','windows'].includes(data.platform ?? '') ||
        !Array.isArray(data.scopes) || data.scopes.length!==1 || data.scopes[0]!=='agent:enroll')
      throw new Error('Invalid machine request.');
    return data;
  }
  if (data?.workspace !== workspace || data.id !== id || !['cli','mcp'].includes(data.client) ||
      !Array.isArray(data.scopes) || !data.scopes.length || !data.scopes.every(s=>typeof s==='string') ||
      !data.environment || !Number.isFinite(data.expires) || typeof data.grantMinutes!=='number' || !Number.isFinite(data.grantMinutes) || data.grantMinutes <= 0)
    throw new Error('Invalid connection request.');
  return data;
}

export function pendingPlans(plans: AssistantPlan[], now: number) {
  return plans.filter(plan => plan.state === 'pending' && plan.expires > now);
}

export function enrollmentID(hash:string) {
  const id = hash.slice('#request='.length);
  return hash.startsWith('#request=') && validID(id) && id===id.toLowerCase() ? id : '';
}

export function checkEnrollment(data:ConnectionRequest, id:string, workspace:string) {
  checkGrant(data,id,workspace);
  if (data.client!=='machine' ||
      (data.port!==undefined && (!Number.isInteger(data.port) || data.port<1024 || data.port>65535)) ||
      (data.stage!==undefined && !['approved','installing','claimed','running','reported','failed'].includes(data.stage)) ||
      (data.stage==='reported' && (typeof data.serverId!=='string' || !validID(data.serverId))))
    throw new Error('Invalid enrollment.');
  return data;
}
