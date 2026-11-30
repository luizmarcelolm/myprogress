/** What the passkey client reports when something goes wrong (Better Auth error shape). */
export type PasskeyFailure = {
  code?: string | undefined;
  message?: string | undefined;
  status?: number | undefined;
};

const WAIT = "Muitas tentativas. Aguarde um minuto.";

/**
 * Sign-in with the fingerprint. One message for every failure except the rate limit, like the
 * password login: it never says whether a key exists, the account is blocked, or the phone refused.
 */
export function signInFailureMessage(error: PasskeyFailure): string {
  if (error.status === 429) return WAIT;
  return "Não deu para entrar com a digital. Confirme a digital no celular ou use e-mail e senha.";
}

/** Registering the fingerprint of this phone (Perfil > Digital). */
export function registerFailureMessage(error: PasskeyFailure): string {
  if (error.status === 429) return WAIT;
  switch (error.code) {
    case "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED":
      return "Este celular já está cadastrado.";
    case "ERROR_CEREMONY_ABORTED":
      return "Cadastro da digital cancelado.";
    case "SESSION_NOT_FRESH":
      return "Por segurança, saia e entre de novo com e-mail e senha, e tente outra vez.";
  }
  if (error.status === 403) {
    return "Por segurança, saia e entre de novo com e-mail e senha, e tente outra vez.";
  }
  return "Não deu para ativar a digital. Confira se o celular tem uma digital cadastrada nas configurações.";
}
