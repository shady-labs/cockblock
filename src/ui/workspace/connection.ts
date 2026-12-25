import type {AssistantPlan, ConnectionRequest} from '../shared/contracts';

export const validID = (id:string) => /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(id);

export function requestID(hash:string) {
  const prefix = '#developers?request=';
  if (!hash.startsWith(prefix)) return '';
  const id = hash.slice(prefix.length);
  return validID(id) ? id : 'invalid';
}

export function checkGrant(data:ConnectionRequest, id:string, workspace:string) {
  if (data?.workspace !== workspace || data.id !== id || !['cli','mcp'].includes(data.client) ||
      !Array.isArray(data.scopes) || !data.scopes.length || !data.scopes.every(s=>typeof s==='string') ||
      !data.environment || !Number.isFinite(data.expires) || !Number.isFinite(data.grantMinutes) || data.grantMinutes <= 0)
    throw new Error('Invalid connection request.');
  return data;
}

export function pendingPlans(plans: AssistantPlan[], now: number) {
  return plans.filter(plan => plan.state === 'pending' && plan.expires > now);
}
