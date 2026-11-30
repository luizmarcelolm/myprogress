"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseSkipped, skipSlot } from "@/lib/training/workout-state";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function read(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? "[]";
  } catch {
    return "[]";
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the order only lasts until the screen is closed.
  }
  listeners.forEach((listener) => listener());
}

/**
 * The exercises skipped in this workout ("Pular"), in the order they were skipped. Kept on the
 * phone, so leaving the screen and coming back does not bring a skipped exercise to the front.
 */
export function useSkippedSlots(sessionId: string) {
  const key = `workout-skipped:${sessionId}`;
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => "[]",
  );
  const skipped = useMemo(() => parseSkipped(raw), [raw]);
  const skip = useCallback(
    (planExerciseId: string) =>
      write(key, JSON.stringify(skipSlot(parseSkipped(read(key)), planExerciseId))),
    [key],
  );
  const clear = useCallback(() => write(key, null), [key]);
  return { skipped, skip, clear };
}
