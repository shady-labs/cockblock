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
  | { data: T; error?: string; receivedAt: number }
  | { data?: undefined; error?: string; receivedAt?: undefined };

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, revision: number, pollMs?: number) {
  const [result, setResult] = useState<Resource<T>>({});
  const [retry, setRetry] = useState(0);
  const refresh = useCallback(() => setRetry(value => value + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function request() {
      if (controller.signal.aborted || pending || (pollMs && document.hidden)) return;
      pending = true;
      const started = performance.now();
      try {
        const data = await load(controller.signal);
        if (!controller.signal.aborted) setResult({ data, receivedAt: Date.now() });
      } catch (error) {
        if (!controller.signal.aborted) setResult(current => ({ ...current, error: errorMessage(error) }));
      } finally {
        pending = false;
        if (pollMs && !controller.signal.aborted && !document.hidden) {
          timer = setTimeout(() => void request(), Math.max(0, pollMs - (performance.now() - started)));
        }
      }
    }
    function onVisibility() {
      clearTimeout(timer);
      if (!document.hidden) void request();
    }
    if (pollMs) document.addEventListener('visibilitychange', onVisibility);
    void request();
    return () => {
      controller.abort();
      clearTimeout(timer);
      if (pollMs) document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [load, revision, retry, pollMs]);
  return { ...result, refresh };
}
