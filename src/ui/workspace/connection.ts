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

// The API validates routability and enforces policy. Reject ambiguous display text
// and accidental credentials before rendering a proposal or submitting a form.
export function validEndpoint(value:string) {
  if(typeof value!=='string'||!value||value.length>300||/[^!-~]|[?#@%\\]/.test(value))return false;
  const http=/^https?:\/\//.test(value);
  if(!http&&!/^(?:[a-z0-9.-]+|\[[0-9a-f:]+\]):[1-9]\d{0,4}$/.test(value))return false;
  try{
    const u=new URL(http?value:'tcp://'+value);
    const h=u.hostname;
    if(!/^[A-Za-z0-9/._~-]*$/.test(u.pathname)||/ova_|ovi_|dba_|ovl_|gh[pousr]_|github_pat_|sk-|eyJ[a-z0-9]{8}|[a-z0-9_-]{40,}/i.test(u.pathname))return false;
    if(h.startsWith('[')){
      if(!/^\[[23]/.test(h))return false;
    }else{
      if(!h.includes('.')||h.endsWith('.')||/\.(localhost|local|internal|home)$/.test(h))return false;
      if(/^(0|10|127|192\.168|169\.254|172\.(1[6-9]|2\d|3[01]))\./.test(h))return false;
    }
    return u.port!=='0' && (http ? u.href===value || u.href===value+'/' : u.host===value);
  }catch{return false;}
}

export function checkEnrollment(data:ConnectionRequest, id:string, workspace:string) {
  checkGrant(data,id,workspace);
  const c=data.coverage;
  if (data.client!=='machine' ||
      (data.monitorTarget!==undefined && !validEndpoint(data.monitorTarget)) ||
      (c!==undefined && (!data.monitorTarget || !data.stage || !c ||
        !['waiting','failed','linked'].includes(c.state) ||
        (c.state==='linked' && (data.stage!=='reported' || !c.monitorId || !/^[A-Za-z0-9_-]{1,64}$/.test(c.monitorId))) ||
        (c.checkedAt!==undefined && c.checkedAt!==null && !Number.isFinite(c.checkedAt)))) ||
      (data.port!==undefined && (!Number.isInteger(data.port) || data.port<1024 || data.port>65535)) ||
      (data.stage!==undefined && !['approved','installing','claimed','running','reported','failed'].includes(data.stage)) ||
      (data.stage==='reported' && (typeof data.serverId!=='string' || !validID(data.serverId))))
    throw new Error('Invalid enrollment.');
  return data;
}
