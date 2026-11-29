// Errors raised before any byte reached the server, so repeating the request is safe even
// for writes. Anything else (a reset after sending, an HTTP error) is never retried.
const CONNECT_PHASE_CODES = new Set([
  "ENOTFOUND",
  "EAI_AGAIN",
  "ECONNREFUSED",
  "ENETUNREACH",
  "ETIMEDOUT",
  "UND_ERR_CONNECT_TIMEOUT",
]);

export function isConnectPhaseError(error: unknown): boolean {
  if (!(error instanceof TypeError)) return false;
  const cause = (error as { cause?: { code?: unknown; errors?: { code?: unknown }[] } }).cause;
  const codes = [cause?.code, ...(cause?.errors ?? []).map((e) => e.code)];
  return codes.some((code) => typeof code === "string" && CONNECT_PHASE_CODES.has(code));
}

type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

/** fetch that retries a few times, with a short pause, on connection-phase network errors. */
export function withConnectRetry(fetchFn: FetchFn, attempts = 3, pauseMs = 200): FetchFn {
  return async (input, init) => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await fetchFn(input, init);
      } catch (error) {
        if (attempt >= attempts || !isConnectPhaseError(error)) throw error;
        await new Promise((resolve) => setTimeout(resolve, pauseMs * attempt));
      }
    }
  };
}
