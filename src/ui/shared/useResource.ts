import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from './http';

type Resource<T> =
  | { data: T; error?: string }
  | { data?: undefined; error?: string };

export function useResource<T>(load: (signal: AbortSignal) => Promise<T>, revision: number, pollMs?: number, pauseForDialog = false) {
  const [result, setResult] = useState<Resource<T>>({});
  const [updatedAt, setUpdatedAt] = useState(0);
  const [retry, setRetry] = useState(0);
  const refresh = useCallback(() => setRetry(value => value + 1), []);
  useEffect(() => {
    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function request(background = false) {
      if (pollMs && document.hidden) return;
      if (background && pauseForDialog && document.querySelector('dialog[open]')) {
        timer = setTimeout(() => void request(true), pollMs);
        return;
      }
      controller = new AbortController();
      const { signal } = controller;
      const started = performance.now();
      try {
        const data = await load(signal);
        if (!signal.aborted) setResult({ data });
      } catch (error) {
        if (!signal.aborted) setResult(current => ({ ...current, error: errorMessage(error) }));
      } finally {
        if (!signal.aborted) setUpdatedAt(Date.now());
        if (pollMs && !signal.aborted && !document.hidden) {
          timer = setTimeout(() => void request(true), Math.max(0, pollMs - (performance.now() - started)));
        }
      }
    }
    function onVisibility() {
      clearTimeout(timer);
      controller?.abort();
      if (!document.hidden) void request();
    }
    if (pollMs) document.addEventListener('visibilitychange', onVisibility);
    void request();
    return () => {
      controller?.abort();
      clearTimeout(timer);
      if (pollMs) document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [load, revision, retry, pollMs, pauseForDialog]);
  return { ...result, refresh, updatedAt };
}
