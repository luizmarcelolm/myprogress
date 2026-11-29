import { describe, expect, it } from "vitest";
import { readQueue, writeQueue, type QueuedOp } from "./offline-queue";

function fakeStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
    data,
  };
}

const op: QueuedOp = {
  kind: "finish",
  payload: { sessionId: "s1", finishedAt: "2026-03-02T10:00:00.000Z" },
};

describe("offline queue", () => {
  it("keeps what was queued and drops the key when it empties", () => {
    const storage = fakeStorage();
    writeQueue(storage, "k", [op]);
    expect(readQueue(storage, "k")).toEqual([op]);
    writeQueue(storage, "k", []);
    expect(storage.data.has("k")).toBe(false);
  });

  it("survives garbage in storage", () => {
    const storage = fakeStorage();
    storage.setItem("k", "{not json");
    expect(readQueue(storage, "k")).toEqual([]);
    storage.setItem("k", JSON.stringify([{ kind: "nope" }, op, 5]));
    expect(readQueue(storage, "k")).toEqual([op]);
  });
});
