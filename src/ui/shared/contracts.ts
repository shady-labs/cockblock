export type Theme = 'light' | 'graphite';
export type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';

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
  paused: boolean;
  status: string;
  recentChecks?: Check[];
  checkedAt?: number;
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
  subscription: string;
  event: string;
  state: string;
  detail?: string;
  created: number;
}

export interface Service {
  id: string;
  name: string;
  state: string;
  source?: string;
  daily?: Record<number, number>;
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
  uptime: number;
  services?: {
    docker: string;
    config: string;
    containers: { name: string; state: string; health: string }[];
    checks: { name: string; type: string; up: boolean; code?: number; latency: number }[];
  };
}

export interface Server {
  id: string;
  name: string;
  state: string;
  history: ServerSample[];
  code?: string;
}

export interface RadarItem {
  slug: string;
  name: string;
  state: string;
  period: number;
  checked: number | null;
  samples: {time: number; latency: number | null; state: string}[] | null;
  windows: {days: number; passing: number; total: number; since: number}[] | null;
  incidents: {opened: number; resolved: number | null}[] | null;
}
