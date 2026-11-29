import { createHash } from "node:crypto";

export const MAX_STACK_BYTES = 4096;
export const MAX_MESSAGE_CHARS = 500;

const RULES: [RegExp, string][] = [
  // Drizzle puts the query parameters (which can be health data) after "params:".
  [/\n?params:[\s\S]*$/i, "\nparams: [removido]"],
  [/\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s'"`<>]+/gi, "[conexão removida]"],
  [/\bBearer\s+[A-Za-z0-9._~+/=-]+/gi, "Bearer [removido]"],
  [/\b(?:set-)?cookie\s*[:=]\s*[^\n]+/gi, "cookie: [removido]"],
  [
    /[\w-]*(?:secret|password|senha|token|api[_-]?key|authorization)[\w-]*\s*[=:]\s*\S+/gi,
    "[segredo removido]",
  ],
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[e-mail removido]"],
  // Long ids, tokens and hashes.
  [/\b[A-Za-z0-9_-]{32,}\b/g, "[id removido]"],
];

/** Removes what must never reach the error log: secrets, tokens, cookies, e-mails, query values. */
export function sanitizeText(text: string): string {
  return RULES.reduce(
    (current, [pattern, replacement]) => current.replace(pattern, replacement),
    text,
  );
}

/** Cuts a text to at most `bytes` bytes of UTF-8 (a stack trace is cut at 4 KB). */
export function truncateBytes(text: string, bytes = MAX_STACK_BYTES): string {
  if (Buffer.byteLength(text, "utf8") <= bytes) return text;
  let cut = text.slice(0, bytes);
  while (Buffer.byteLength(cut, "utf8") > bytes) cut = cut.slice(0, -1);
  return cut;
}

export function sanitizeError(input: { message: string; stack?: string | null }) {
  const message = sanitizeText(input.message).slice(0, MAX_MESSAGE_CHARS);
  const stack = input.stack ? truncateBytes(sanitizeText(input.stack)) : null;
  return { message, stack };
}

/** The route without query string and without secrets (invite tokens live in the URL). */
export function sanitizeRoute(path: string): string {
  const withoutQuery = path.split("?")[0] ?? path;
  return withoutQuery.replace(/\/convite\/[^/]+/, "/convite/[token]").slice(0, 200) || "/";
}

/** What makes two errors "equal" (docs/escopo.md 7): same message on the same route. */
export function fingerprintOf(message: string, route: string): string {
  return createHash("sha256").update(`${route}\n${message}`).digest("hex");
}
