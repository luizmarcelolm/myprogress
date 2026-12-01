import { describe, expect, it } from "vitest";
import { isUnknownPasskey, signalUnknownPasskey } from "./passkey-signal";

describe("isUnknownPasskey", () => {
  it("is true only for the server answer that the passkey does not exist", () => {
    expect(isUnknownPasskey({ code: "PASSKEY_NOT_FOUND" })).toBe(true);
    expect(isUnknownPasskey({ code: "AUTH_CANCELLED" })).toBe(false);
    expect(isUnknownPasskey({})).toBe(false);
  });
});

describe("signalUnknownPasskey", () => {
  it("returns false when the browser has no such API", async () => {
    expect(await signalUnknownPasskey("abc")).toBe(false);
  });
});
