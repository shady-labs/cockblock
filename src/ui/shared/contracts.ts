export type Theme = 'light' | 'graphite';
export type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface WorkspaceLimits {
  monitorLimit?: number;
  serverLimit?: number;
  hookLimit?: number;
}

export interface Workspace {
  slug: string;
  name: string;
  pilot?: boolean;
}

export interface Account {
  user: { name: string };
  workspace: Workspace;
  workspaces: Workspace[];
  admin?: boolean;
  expires?: number;
}

export type Session = Account | { user: null };

export interface List<T> { items: T[] }

export interface Check {
  time: number;
  state: string;
  detail?: string;
  latency?: number;
}

export interface Monitor {
  id: string;
  name: string;
  type: 'http' | 'tcp' | 'heartbeat';
  target?: string;
  intervalSeconds: number;
  failureThreshold: number;
  published: boolean;
  visibility?: 'private' | 'status' | 'radar' | 'both';
  paused: boolean;
  status: string;
  recentChecks?: Check[];
  checkedAt?: number;
  createdAt?: number;
  freshness?: string;
  heartbeatPath?: string;
}

export interface Webhook {
  id: string;
  name: string;
  event: string;
  monitor?: string;
  enabled: boolean;
}

export interface Delivery {
  id?: string;
  subscription: string;
  event: string;
  state: string;
  detail?: string;
  created: number;
}

export interface Service {
  checkedAt?:number;
  intervalSeconds?:number;
  freshness?:string;
  id: string;
  name: string;
  state: string;
  source?: string;
  daily?: Record<number, number>;
  windows?: {since?:number; observed?:number; days:number; until:number; total:number; passing:number; buckets:{slot:number;total:number;passing:number;degraded:boolean}[]}[];
  uptime?: number;
}

export interface Services extends List<Service> { monitors: Service[] }

export interface IncidentUpdate { state: string; time: number; message: string }
export interface Incident {
  id: string;
  title: string;
  state: string;
  impact: string;
  opened: number;
  componentId?: string;
  monitorId?: string;
  automatic?: boolean;
  updates: IncidentUpdate[];
}

export interface Page {
  title: string;
  description: string;
  theme: Theme;
  enabled: boolean;
  path: string;
}

export interface StatusSnapshot {
  title: string;
  description?: string;
  updatedAt: string;
  theme: Theme;
  components: Service[];
  incidents: Incident[];
}

export interface ServerSample {
  os?: 'linux' | 'darwin' | 'windows';
  time: number;
  cpu: number;
  memory: number;
  memoryUsed: number;
  disk: number;
  diskUsed: number;
  rx: number;
  tx: number;
  kernel: string;
  arch: string;
  cores?: number;
  uptime: number;
  services?: {
    docker: string;
    dockerIssue?:string;
    dockerComplete?:boolean;
    dockerObservedAt?:number;
    dockerLimit?:number;
    checksComplete?:boolean;
    checksObservedAt?:number;
    checksIssue?:string;
    config: string;
    containers: { name: string; state: string; health: string }[];
    checks: { name: string; type: string; up: boolean; code?: number; latency: number }[];
  };
}

export interface AgentUpdate {
  version?: string;
  managed?: boolean;
  kind?: 'windows' | 'macos' | 'linux' | 'docker';
  state?: 'idle' | 'checking' | 'current' | 'available' | 'scheduled' | 'updating' | 'failed' | 'rolled_back';
  latest?: string;
  checkedAt?: number;
  updatedAt?: number;
  checkId?: number;
}

export interface UpdatePolicy {
  automatic: boolean;
  pin: string;
  windowUTC: string;
  checkId: number;
}

export interface Server {
  agent?: AgentUpdate;
  updatePolicy?: UpdatePolicy;
  enrollmentState?: 'unclaimed'|'expired'|'claimed'|'active'|'failed';
  id: string;
  name: string;
  state: string;
  history: ServerSample[];
  code?: string;
}

export interface RadarFeed {
  items: RadarItem[];
  serverTime?: number;
}

export interface RadarBucket {
  slot: number;
  total: number;
  passing: number;
  latency: number | null;
  state: 'operational' | 'degraded' | 'down';
}

export interface RadarItem {
  nextDue?: number;
  slug: string;
  name: string;
  state: string;
  period: number;
  checked: number | null;
  samples: {time: number; latency: number | null; state: string}[] | null;
  windows: {days: number; passing: number; total: number; since: number; observed?:number; until?: number; buckets?: RadarBucket[]}[] | null;
  incidents: {opened: number; resolved: number | null}[] | null;
}

interface WorkspaceRow {
  slug: string; name: string; handle?: string; monitors: number; monitor_limit: number;
  servers: number; server_limit: number; hooks: number; hook_limit: number;
  incidents: number; agent_signup: boolean; webhook_signup: boolean;
}
interface UserRow { id: string; handle: string; name: string; created: number; sessions: number; owner: boolean; admin: boolean; suspended: boolean }
export interface AdminOverview {
  handle: string; now: number; until: number; worker: boolean; canManageAdmins: boolean;
  settings: { completed?:number; last_failure?:number; overdue?:number; oldest_due?:number; heartbeat: number; capacity: number };
  workspaces: WorkspaceRow[];
  users: UserRow[];
  servers: { id: string; workspace: string; name: string; seen?: number; cpu?: number; used: number; memory: number; disk_used: number; disk: number }[];
  monitors: { id: string; workspace: string; name: string; kind: string; paused: boolean; state: string; failures: number; checked?: number }[];
  deliveries: { id: string; workspace: string; event: string; state: string; attempts: number; created: number }[];
  audit: { id: string; created: number; handle?: string; action: string; target: string; detail: string }[];
}

export interface DemoSource {
  request(path: string, method?: Method, payload?: object): unknown;
}

export interface MonitorAnalytics {
  since?:number; observed?:number;
  until:number; width:number; slots:number; total:number; passing:number;
  average:number|null; min:number|null; max:number|null; p95:number|null; p99:number|null;
  buckets:RadarBucket[];
}
export interface MetricHistory {
  until:number; width:number; slots:number;
  items:{time:number;count:number;sums:number[];peaks:number[]}[];
}

export interface DeveloperKey {
  client?: 'key'|'cli'|'mcp';
  id: string;
  name: string;
  scopes: string[];
  created: number;
  expires: number;
  lastUsed: number | null;
  revoked: number | null;
}
export interface IssuedKey { key: DeveloperKey; token: string }
export interface Deployment { id: string; environment: string; commit: string; created: number }
export interface DeveloperOverview {
  keys: DeveloperKey[];
  audit: { keyId: string; name: string; action: string; created: number }[];
  deployments: Deployment[];
}

export interface Coverage {
  state:'waiting'|'linked'|'failed';
  monitorId?:string;
  created?:boolean;
  error?:string;
  checkedAt?:number;
  status?:string;
}

export interface ConnectionRequest {
  monitorTarget?:string;
  coverage?:Coverage;
  id:string;
  client:'cli'|'mcp'|'machine';
  name?:string;
  platform?:'windows'|'darwin'|'linux';
  scopes:string[];
  expires:number;
  environment:string;
  workspace:string;
  grantMinutes?:number;
  port?:number;
  serverId?:string;
  stage?:'approved'|'installing'|'claimed'|'running'|'reported'|'failed';
}
export interface AssistantPlan {
  id:string;
  action:string;
  target:string;
  before:string;
  after:string;
  visibility:string;
  expires:number;
  digest:string;
  state:'pending'|'applied'|'cancelled'|'expired'|'stale'|'revoked';
}
export interface AssistantActivity {
  events:{id:string; tool:string; client:string; actor:string; created:number;
    decision:string; outcome:string; planId:string|null}[];
  nextCursor:string;
  plans:AssistantPlan[];
  writesEnabled:boolean;
}
