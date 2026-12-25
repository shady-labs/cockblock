import type { Request } from '../shared/http';

export type FeatureCommand = 'new-monitor' | 'add-server' | 'new-alert' | 'new-component' | 'post-incident' | 'page-settings';

export interface FeatureProps {
  api: Request;
  workspace: string;
  demo: boolean;
  pilot: boolean;
  revision: number;
  command?: FeatureCommand;
  consumeCommand?(): void;
}
