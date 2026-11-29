import { describe, expect, it } from "vitest";
import {
  generateInviteToken,
  hashInviteToken,
  inviteExpiry,
  inviteStatus,
  isWellFormedToken,
} from "./token";

const now = new Date("2026-01-10T12:00:00Z");

describe("invite token", () => {
  it("generates long, unique, well-formed tokens", () => {
    const a = generateInviteToken();
    const b = generateInviteToken();
    expect(a).not.toBe(b);
    expect(isWellFormedToken(a)).toBe(true);
  });

  it("hashes deterministically and never returns the token", () => {
    const token = generateInviteToken();
    expect(hashInviteToken(token)).toBe(hashInviteToken(token));
    expect(hashInviteToken(token)).not.toContain(token);
    expect(hashInviteToken(token)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("rejects malformed tokens", () => {
    expect(isWellFormedToken("")).toBe(false);
    expect(isWellFormedToken("abc")).toBe(false);
    expect(isWellFormedToken("a".repeat(43) + "!")).toBe(false);
  });

  it("expires exactly 24 hours after creation", () => {
    expect(inviteExpiry(now).toISOString()).toBe("2026-01-11T12:00:00.000Z");
  });
});

describe("inviteStatus", () => {
  const base = { expiresAt: new Date("2026-01-11T12:00:00Z"), usedAt: null, revokedAt: null };

  it("is valid before expiry", () => {
    expect(inviteStatus(base, now)).toBe("valid");
  });
  it("is expired at and after the expiry time", () => {
    expect(inviteStatus(base, new Date("2026-01-11T12:00:00Z"))).toBe("expired");
    expect(inviteStatus(base, new Date("2026-01-12T00:00:00Z"))).toBe("expired");
  });
  it("is used once consumed", () => {
    expect(inviteStatus({ ...base, usedAt: now }, now)).toBe("used");
  });
  it("is revoked when cancelled, even if also expired", () => {
    expect(inviteStatus({ ...base, revokedAt: now }, new Date("2027-01-01T00:00:00Z"))).toBe(
      "revoked",
    );
  });
});
