// Next.js calls this for every error raised while handling a request (pages, Server Actions and
// Route Handlers). The errors go to `error_log`, which the administrator reads in the app.
export async function onRequestError(
  error: unknown,
  request: { path: string; method: string },
): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logError } = await import("./server/errors");
  const err = error instanceof Error ? error : new Error(String(error));
  await logError({
    source: "server",
    route: request.path,
    message: err.message,
    stack: err.stack,
  });
}
