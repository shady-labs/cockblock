import type { Request } from '../shared/http';

export type FeatureCommand = 'new-monitor' | 'add-server' | 'add-docker' | 'add-cloud' | 'new-alert' | 'new-component' | 'post-incident' | 'page-settings';

export interface FeatureProps {
  api: Request;
  workspace: string;
  demo: boolean;
  visit?: boolean;
  cloudTarget?: string;
  pilot: boolean;
  revision: number;
  command?: FeatureCommand;
  consumeCommand?(): void;
}
