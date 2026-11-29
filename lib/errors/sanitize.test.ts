import { describe, expect, it } from "vitest";
import {
  MAX_STACK_BYTES,
  fingerprintOf,
  sanitizeError,
  sanitizeRoute,
  sanitizeText,
  truncateBytes,
} from "./sanitize";

describe("what never reaches the error log", () => {
  it("removes connection strings", () => {
    const text =
      "connect failed postgresql://user:p4ss@ep-cool-123.sa-east-1.aws.neon.tech/db?sslmode=require";
    const clean = sanitizeText(text);
    expect(clean).not.toContain("p4ss");
    expect(clean).not.toContain("neon.tech");
    expect(clean).toContain("[conexão removida]");
  });

  it("cuts the query parameters Drizzle appends (they can be health data)", () => {
    const text =
      'Failed query: insert into "body_measurement" (weight_kg) values ($1)\nparams: 65.4,90';
    const clean = sanitizeText(text);
    expect(clean).toContain("Failed query: insert into");
    expect(clean).not.toContain("65.4");
  });

  it("removes tokens, cookies, secrets and e-mails", () => {
    expect(sanitizeText("Authorization: Bearer abc.def-123")).not.toContain("abc.def");
    expect(sanitizeText("cookie: better-auth.session_token=xyz")).not.toContain("xyz");
    expect(sanitizeText("BETTER_AUTH_SECRET=super-secret-value")).not.toContain(
      "super-secret-value",
    );
    expect(sanitizeText("user ana@example.com failed")).not.toContain("ana@example.com");
    expect(sanitizeText("token QUP6-YHNvpycgHxTOCQitwvSasncLUcaKHah4a5TIkU is bad")).not.toContain(
      "QUP6",
    );
  });

  it("keeps ordinary messages readable", () => {
    expect(sanitizeText("Cannot read properties of undefined (reading 'id')")).toBe(
      "Cannot read properties of undefined (reading 'id')",
    );
  });

  it("cuts the stack at 4 KB and the message at 500 characters", () => {
    const result = sanitizeError({
      message: "x".repeat(900),
      stack: "at foo (file.ts:1:1)\n".repeat(500),
    });
    expect(result.message.length).toBeLessThanOrEqual(500);
    expect(Buffer.byteLength(result.stack ?? "", "utf8")).toBeLessThanOrEqual(MAX_STACK_BYTES);
    expect(truncateBytes("ação".repeat(2000)).length).toBeLessThan(2000 * 4);
    expect(Buffer.byteLength(truncateBytes("ação".repeat(2000)), "utf8")).toBeLessThanOrEqual(
      MAX_STACK_BYTES,
    );
  });
});

describe("route and fingerprint", () => {
  it("drops the query string and hides invite tokens", () => {
    expect(sanitizeRoute("/plano?x=1")).toBe("/plano");
    expect(sanitizeRoute("/convite/QUP6-YHNvpycgHxTOCQitwvSasncLUcaKHah4a5TIkU")).toBe(
      "/convite/[token]",
    );
  });

  it("equal errors share a fingerprint; a different route or message does not", () => {
    expect(fingerprintOf("boom", "/hoje")).toBe(fingerprintOf("boom", "/hoje"));
    expect(fingerprintOf("boom", "/hoje")).not.toBe(fingerprintOf("boom", "/plano"));
    expect(fingerprintOf("boom", "/hoje")).not.toBe(fingerprintOf("bang", "/hoje"));
  });
});
