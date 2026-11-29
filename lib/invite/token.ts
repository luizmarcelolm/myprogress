import { createHash, randomBytes } from "node:crypto";

export const INVITE_TTL_HOURS = 24;

/** Random URL-safe token (256 bits). Only its hash is stored. */
export function generateInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function inviteExpiry(createdAt: Date): Date {
  return new Date(createdAt.getTime() + INVITE_TTL_HOURS * 60 * 60 * 1000);
}

export type InviteState = {
  expiresAt: Date;
  usedAt: Date | null;
  revokedAt: Date | null;
};

export type InviteStatus = "valid" | "expired" | "used" | "revoked";

export function inviteStatus(invite: InviteState, now: Date): InviteStatus {
  if (invite.revokedAt) return "revoked";
  if (invite.usedAt) return "used";
  if (invite.expiresAt.getTime() <= now.getTime()) return "expired";
  return "valid";
}

/** Token shape check, so obviously bad input never reaches the database. */
export function isWellFormedToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}
