import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../shared/http';
import type { Request } from '../shared/http';

export type FeatureCommand = 'new-monitor' | 'add-server' | 'new-alert' | 'new-component' | 'post-incident' | 'page-settings';

export interface FeatureProps {
  api: Request;
  demo: boolean;
  pilot: boolean;
  revision: number;
  command?: FeatureCommand;
  consumeCommand?(): void;
}

type Resource<T> =
  | { data: T; error?: string }
  | { data?: undefined; error?: string };

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, revision: number) {
  const [result, setResult] = useState<Resource<T>>({});
  const [retry, setRetry] = useState(0);
  const refresh = useCallback(() => setRetry(value => value + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ data });
    }, error => {
      if (!controller.signal.aborted) setResult(current => ({ ...current, error: errorMessage(error) }));
    });
    return () => controller.abort();
  }, [load, revision, retry]);
  return { ...result, refresh };
}
