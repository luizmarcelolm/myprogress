import { describe, expect, it } from "vitest";
import { forgetPasskeyHere, hasPasskeyHere, rememberPasskeyHere } from "./passkey-device";

const fakeStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
};

describe("fingerprint activated on this phone", () => {
  it("starts as not activated, is remembered, and can be forgotten", () => {
    const store = fakeStorage();
    expect(hasPasskeyHere(store)).toBe(false);
    rememberPasskeyHere(store);
    expect(hasPasskeyHere(store)).toBe(true);
    forgetPasskeyHere(store);
    expect(hasPasskeyHere(store)).toBe(false);
  });

  it("never throws when the storage is blocked or missing", () => {
    const blocked = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(hasPasskeyHere(blocked)).toBe(false);
    expect(() => rememberPasskeyHere(blocked)).not.toThrow();
    expect(() => forgetPasskeyHere(blocked)).not.toThrow();
    expect(hasPasskeyHere(null)).toBe(false);
    expect(() => rememberPasskeyHere(null)).not.toThrow();
  });
});
