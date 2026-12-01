import { describe, expect, it } from "vitest";
import { failureCode, registerFailureMessage, signInFailureMessage } from "./passkey-messages";

describe("sign-in with the fingerprint", () => {
  it("tells the person to wait when the rate limit is hit", () => {
    expect(signInFailureMessage({ status: 429 })).toBe("Muitas tentativas. Aguarde um minuto.");
  });

  it("uses one message for every other failure, so nothing about the account leaks", () => {
    const failures = [
      { status: 400, code: "AUTH_CANCELLED", message: "Auth cancelled" },
      { status: 401, message: "Passkey not found" },
      { status: 403, message: "Conta indisponível." }, // blocked account
      { status: 500 },
    ];
    const messages = new Set(failures.map(signInFailureMessage));
    expect(messages.size).toBe(1);
    expect([...messages][0]).toContain("e-mail e senha");
    expect([...messages][0]).not.toMatch(/bloquead|indispon/i);
  });
});

describe("registering the fingerprint", () => {
  it("explains the cases the person can act on", () => {
    expect(
      registerFailureMessage({ code: "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED", status: 400 }),
    ).toBe("Este celular já está cadastrado.");
    expect(registerFailureMessage({ code: "ERROR_CEREMONY_ABORTED", status: 400 })).toBe(
      "Cadastro da digital cancelado.",
    );
    expect(registerFailureMessage({ status: 429 })).toContain("Aguarde");
  });

  it("asks for a new password sign-in when the session is too old", () => {
    for (const error of [{ code: "SESSION_NOT_FRESH", status: 403 }, { status: 403 }]) {
      expect(registerFailureMessage(error)).toContain("entre de novo com e-mail e senha");
    }
  });

  it("falls back to a message that points at the phone's own settings", () => {
    expect(registerFailureMessage({ status: 500 })).toContain("digital cadastrada");
  });
});

describe("failureCode", () => {
  it("joins the error code and the status, leaving out what is missing", () => {
    expect(failureCode({ code: "ERROR_CEREMONY_ABORTED", status: 400 })).toBe(
      "ERROR_CEREMONY_ABORTED / 400",
    );
    expect(failureCode({ status: 500 })).toBe("500");
    expect(failureCode({})).toBe("");
  });
});
