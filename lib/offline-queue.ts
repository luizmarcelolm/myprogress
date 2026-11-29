import type { FinishWorkoutInput, LogSetInput } from "@/lib/schemas/workout";

/** Things done in the gym that still have to reach the server (bad connection). */
export type QueuedOp =
  { kind: "set"; payload: LogSetInput } | { kind: "finish"; payload: FinishWorkoutInput };

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const isOp = (value: unknown): value is QueuedOp => {
  if (typeof value !== "object" || value === null) return false;
  const op = value as { kind?: unknown; payload?: unknown };
  return (op.kind === "set" || op.kind === "finish") && typeof op.payload === "object";
};

export function readQueue(storage: StorageLike, key: string): QueuedOp[] {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(key) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isOp) : [];
  } catch {
    return [];
  }
}

export function writeQueue(storage: StorageLike, key: string, ops: readonly QueuedOp[]): void {
  try {
    if (ops.length === 0) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(ops));
  } catch {
    // Storage full or blocked: the set still lives in memory while the screen is open.
  }
}
