import { useEffect, useRef, useState } from 'react';
import { change, request, RequestError } from './client';

export function useResource<T>(path: string) {
  const [seen, setSeen] = useState<{ path: string; data: T }>();
  const [failure, setFailure] = useState<{ path: string; error: unknown }>();
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let controller: AbortController;
    function refresh() {
      if (document.visibilityState === 'hidden') return;
      controller?.abort();
      const pending = new AbortController();
      controller = pending;
      request<T>(path, { signal: pending.signal }).then(
        (data) => {
          if (pending.signal.aborted) return;
          setSeen({ path, data });
          setFailure(undefined);
        },
        (error: unknown) => {
          if (pending.signal.aborted) return;
          setSeen(undefined);
          setFailure({ path, error });
        },
      );
    }

    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller?.abort();
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [path, revision]);
  return {
    data: seen?.path === path ? seen.data : undefined,
    error: failure?.path === path ? failure.error : undefined,
    reload: () => setRevision((value) => value + 1),
    update: (data: T) => setSeen({ path, data }),
  };
}

export function useChange(onAccessLost?: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const pending = useRef<AbortController | null>(null);
  useEffect(
    () => () => {
      pending.current?.abort();
      pending.current = null;
    },
    [],
  );
  return {
    busy,
    error,
    async submit<T>(
      path: string,
      method: 'POST' | 'PATCH',
      body: object,
      done: (result: T) => void,
    ) {
      if (pending.current) return;
      const controller = new AbortController();
      pending.current = controller;
      setBusy(true);
      setError(undefined);
      try {
        const result = await change<T>(path, method, body, controller.signal);
        if (!controller.signal.aborted) done(result);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error);
          if (
            error instanceof RequestError &&
            (error.status === 401 || error.status === 403 || error.status === 404)
          )
            onAccessLost?.();
        }
      } finally {
        if (pending.current === controller) pending.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    },
  };
}
