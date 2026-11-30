"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * True when the browser can use passkeys (fingerprint). False on the server and during hydration,
 * so the fingerprint button only shows where it can work.
 */
export function usePasskeySupport(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => typeof window !== "undefined" && "PublicKeyCredential" in window,
    () => false,
  );
}
