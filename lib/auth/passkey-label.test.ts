import { describe, expect, it } from "vitest";
import { withAppLabel } from "./passkey-label";

describe("withAppLabel", () => {
  it("replaces the e-mail shown by the phone with the app name and keeps the rest", () => {
    const options = {
      challenge: "abc",
      rp: { name: "My Progress", id: "x.test" },
      user: { id: "u1", name: "ana@example.com", displayName: "ana@example.com" },
    };
    expect(withAppLabel(options)).toEqual({
      challenge: "abc",
      rp: { name: "My Progress", id: "x.test" },
      user: { id: "u1", name: "My Progress", displayName: "My Progress" },
    });
  });
  it("leaves answers that are not registration options alone", () => {
    expect(withAppLabel(null)).toBeNull();
    expect(withAppLabel({ challenge: "abc" })).toBeNull();
    expect(withAppLabel("text")).toBeNull();
  });
});
