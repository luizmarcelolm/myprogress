"use client";

import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { readQueue, writeQueue, type QueuedOp } from "@/lib/offline-queue";
import { finishWorkoutAction, logSetAction } from "@/server/workout-actions";

const RETRY_MS = 15_000;
const EMPTY: QueuedOp[] = [];

/**
 * Sends sets (and the end of the workout) to the server in order, keeping them on the phone
 * until the server confirms. A bad connection never loses a set: the queue is retried when the
 * phone is back online and every few seconds.
 */
export function useWorkoutSync(sessionId: string) {
  const key = `workout-queue:${sessionId}`;
  // The queue is an external store (localStorage mirror) that React subscribes to.
  const store = useRef({ ops: EMPTY, listeners: new Set<() => void>() });
  const flushing = useRef(false);

  const queue = useSyncExternalStore(
    useCallback((listener: () => void) => {
      const { listeners } = store.current;
      listeners.add(listener);
      return () => void listeners.delete(listener);
    }, []),
    () => store.current.ops,
    () => EMPTY,
  );

  const persist = useCallback(
    (next: QueuedOp[]) => {
      store.current.ops = next.length > 0 ? next : EMPTY;
      writeQueue(window.localStorage, key, next);
      store.current.listeners.forEach((listener) => listener());
    },
    [key],
  );

  const flush = useCallback(async () => {
    if (flushing.current) return;
    flushing.current = true;
    try {
      while (store.current.ops.length > 0) {
        const op = store.current.ops[0] as QueuedOp;
        try {
          const result =
            op.kind === "set"
              ? await logSetAction(op.payload)
              : await finishWorkoutAction(op.payload);
          // An expired login is worth waiting for; any other refusal is final and would block the queue.
          if ("error" in result && result.error.includes("sessão")) break;
        } catch {
          break; // offline: try again later
        }
        persist(store.current.ops.slice(1));
      }
    } finally {
      flushing.current = false;
    }
  }, [persist]);

  useEffect(() => {
    // Whatever a previous visit left on the phone goes out first.
    const stored = readQueue(window.localStorage, key);
    if (stored.length > 0) {
      store.current.ops = [...stored, ...store.current.ops];
      store.current.listeners.forEach((listener) => listener());
    }
    void flush();
    const onOnline = () => void flush();
    window.addEventListener("online", onOnline);
    const timer = window.setInterval(() => void flush(), RETRY_MS);
    return () => {
      window.removeEventListener("online", onOnline);
      window.clearInterval(timer);
    };
  }, [key, flush]);

  const enqueue = useCallback(
    (op: QueuedOp) => {
      persist([...store.current.ops, op]);
      void flush();
    },
    [persist, flush],
  );

  return { queue, enqueue };
}
