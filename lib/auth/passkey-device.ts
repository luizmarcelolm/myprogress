// The browser never says whether a passkey exists for this site (privacy), so the app remembers, in
// this phone's own storage, that the fingerprint was activated here. It is only used to decide
// whether to show the "activate it first" notice before asking the phone for a fingerprint.

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY = "myprogress:passkey-on-this-phone";

function local(): Store | null {
  try {
    return window.localStorage;
  } catch {
    return null; // storage blocked
  }
}

/** True when the fingerprint was activated (or used to sign in) on this phone. */
export function hasPasskeyHere(store: Store | null = local()): boolean {
  try {
    return store?.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function rememberPasskeyHere(store: Store | null = local()): void {
  try {
    store?.setItem(KEY, "1");
  } catch {
    // Storage full or blocked: the notice may show once more, nothing else breaks.
  }
}

export function forgetPasskeyHere(store: Store | null = local()): void {
  try {
    store?.removeItem(KEY);
  } catch {
    // Same as above.
  }
}
