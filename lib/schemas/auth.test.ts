import { describe, expect, it } from "vitest";
import { registerSchema, loginSchema } from "./auth";

const token = "a".repeat(43);

describe("registerSchema", () => {
  it("normalizes e-mail and trims name", () => {
    const r = registerSchema.parse({
      token,
      name: "  Ana ",
      email: " ANA@Ex.com ",
      password: "12345678",
    });
    expect(r.email).toBe("ana@ex.com");
    expect(r.name).toBe("Ana");
  });
  it("rejects short passwords, bad e-mails and bad tokens", () => {
    expect(
      registerSchema.safeParse({ token, name: "Ana", email: "ana@ex.com", password: "1234567" })
        .success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({ token, name: "Ana", email: "nope", password: "12345678" }).success,
    ).toBe(false);
    expect(
      registerSchema.safeParse({ token: "x", name: "Ana", email: "a@b.co", password: "12345678" })
        .success,
    ).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires e-mail and password", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
});
