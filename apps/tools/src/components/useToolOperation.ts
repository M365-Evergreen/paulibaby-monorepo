import { useState, useCallback } from "react";
import type { ExecutionStats } from "./types";

export interface ToolOperation<T> {
  result: T | null;
  busy: boolean;
  error: string | null;
  stats?: ExecutionStats | null;
  clear: () => void;
  run: (fn: () => Promise<T> | T, size: number, sizeFn: (value: T) => number) => void;
  fail: (msg: string) => void;
}

/** Minimal hook used by the demo tools. It tracks a single async operation. */
export function useToolOperation<T = unknown>(): ToolOperation<T> {
  const [result, setResult] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clear = useCallback(() => {
    setResult(null);
    setError(null);
    setBusy(false);
  }, []);

  const run = useCallback(
    (fn: () => Promise<T> | T, _size: number, _sizeFn: (value: T) => number) => {
      setBusy(true);
      setError(null);
      try {
        const maybePromise = fn();
        if (maybePromise instanceof Promise) {
          maybePromise
            .then((v) => {
              setResult(v);
              setBusy(false);
            })
            .catch((e: unknown) => {
              setError(e instanceof Error ? e.message : String(e));
              setBusy(false);
            });
        } else {
          setResult(maybePromise);
          setBusy(false);
        }
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : String(e));
        setBusy(false);
      }
    },
    [],
  );

  const fail = useCallback((msg: string) => {
    setError(msg);
    setBusy(false);
  }, []);

  return { result, busy, error, clear, run, fail };
}
