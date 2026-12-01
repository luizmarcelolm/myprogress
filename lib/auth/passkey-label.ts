/** The only name the phone shows for the app's passkey. */
export const PASSKEY_LABEL = "My Progress";

type RegistrationOptions = { user?: { name?: string; displayName?: string } } & Record<
  string,
  unknown
>;

/**
 * The passkey plugin fills the "display name" of the passkey with the person's e-mail, and the
 * phone shows it. This swaps it for the app name; everything else is left as it came.
 * Returns null when the answer is not a registration answer (nothing to change).
 */
export function withAppLabel(options: unknown): RegistrationOptions | null {
  if (typeof options !== "object" || options === null) return null;
  const { user } = options as RegistrationOptions;
  if (!user || typeof user !== "object") return null;
  return {
    ...(options as RegistrationOptions),
    user: { ...user, name: PASSKEY_LABEL, displayName: PASSKEY_LABEL },
  };
}
