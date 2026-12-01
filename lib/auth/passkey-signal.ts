// A passkey removed from the app stays on the phone (Google Password Manager) and keeps being
// offered at login, but the server no longer knows it ("PASSKEY_NOT_FOUND"). Browsers have a
// "signal" call that tells the phone a passkey is gone so it deletes it; Chrome 132+ supports it.

type SignalApi = {
  signalUnknownCredential?: (options: { rpId: string; credentialId: string }) => Promise<void>;
};

/** Asks the phone to delete a passkey the server does not know. False when the browser cannot. */
export async function signalUnknownPasskey(credentialId: string): Promise<boolean> {
  const api = (typeof PublicKeyCredential === "undefined" ? undefined : PublicKeyCredential) as
    SignalApi | undefined;
  if (!api?.signalUnknownCredential) return false;
  try {
    await api.signalUnknownCredential({ rpId: window.location.hostname, credentialId });
    return true;
  } catch {
    return false;
  }
}

/** The parts of the fingerprint sign-in answer used here. */
export type PasskeySignIn = {
  error?: {
    code?: string | undefined;
    message?: string | undefined;
    status?: number | undefined;
  } | null;
  webauthn?: { response: { id: string } };
};

/** The server answered "no such passkey": the phone offered one that was already removed. */
export function isUnknownPasskey(error: { code?: string | undefined }): boolean {
  return error.code === "PASSKEY_NOT_FOUND";
}
