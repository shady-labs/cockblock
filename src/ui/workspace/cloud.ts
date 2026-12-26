// Local snapshots from a signed-in provider CLI. No account token or instance metadata is uploaded.
export const providers = {
  AWS:{
    label:'AWS', scope:'current AWS account and region',
    docs:'https://docs.aws.amazon.com/cli/latest/reference/ec2/describe-instances.html',
    command:'aws ec2 describe-instances --filters Name=instance-state-name,Values=running --query "Reservations[].Instances[].{id:InstanceId,zone:Placement.AvailabilityZone}" --output json --no-cli-pager',
    sample:'[{"id":"i-0123456789abcdef0","zone":"ap-south-1a"}]'
  },
  GCP:{
    label:'Google Cloud',scope:'active Google Cloud project',
    docs:'https://docs.cloud.google.com/sdk/gcloud/reference/compute/instances/list',
    command:'gcloud compute instances list --filter="status=RUNNING" --format="json(name,zone)"',
    sample:'[{"name":"api-prod","zone":"us-central1-a"}]'
  },
  Azure:{
    label:'Azure',scope:'active Azure subscription',
    docs:'https://learn.microsoft.com/en-us/cli/azure/vm#az-vm-list',
    command:'az vm list --query "[].{id:name,zone:location,group:resourceGroup}" --output json',
    sample:'[{"id":"payments","zone":"eastus","group":"production"}]'
  },
} as const;
export type Provider=keyof typeof providers;

export function parseInventory(provider:Provider,raw:string):string[]{
  const error=new Error('Use the JSON array from the command shown. Include only the requested fields, up to 500 VMs.');
  if(raw.length>250000) throw error;
  let rows:unknown;
  try{ rows=JSON.parse(raw); }catch{ throw error; }
  if(!Array.isArray(rows)||rows.length>500) throw error;
  if(!rows.length) throw new Error('No matches. Check your cloud account, region or project.');
  const targets=new Set<string>();
  for(const r of rows){
    const keys=provider==='AWS'?'id,zone':provider==='GCP'?'name,zone':'group,id,zone';
    if(!r||typeof r!=='object'||Object.keys(r).length!==keys.split(',').length||Object.keys(r).sort().join(',')!==keys||
      Object.values(r).some(v=>typeof v!=='string')) throw error;
    const zone=provider==='GCP'?r.zone.replace(/^https:\/\/(?:www\.googleapis\.com|compute\.googleapis\.com)\/compute\/v1\/projects\/[a-z0-9-]+\/zones\//,''):r.zone;
    const id=provider==='GCP'?r.name:r.id;
    if(!/^[a-z][a-z0-9-]{1,60}$/.test(zone)||!(/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,79}$/.test(id))||
       (provider==='AWS'&&!/^i-(?:[a-f0-9]{8}|[a-f0-9]{17})$/.test(id))||
       (provider==='Azure'&&!/^[A-Za-z0-9_.()-]{1,90}$/.test(r.group))) throw error;
    const label=[providers[provider].label,id,zone,r.group].filter(Boolean).join(' · ');
    if(targets.has(label)) throw new Error('Duplicate VM. Limit the export to one account and check its scope.');
    targets.add(label);
  }
  return [...targets].sort();
}
