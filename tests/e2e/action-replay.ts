import type { Page } from "@playwright/test";

export type CapturedAction = { id: string; url: string };

/**
 * Runs `trigger` (a normal tap in the app) and returns the Server Action it called, so a test can
 * call that same action again by hand with other arguments: the "direct call to the server" of
 * docs/escopo.md 9.2.
 */
export async function captureAction(
  page: Page,
  trigger: () => Promise<void>,
): Promise<CapturedAction> {
  const [request] = await Promise.all([
    page.waitForRequest((r) => r.method() === "POST" && Boolean(r.headers()["next-action"])),
    trigger(),
  ]);
  return { id: request.headers()["next-action"] as string, url: request.url() };
}

/** Calls the captured action with the cookies of `page`'s browser context, but other arguments. */
export async function replayAction(page: Page, action: CapturedAction, args: unknown[]) {
  const response = await page.request.post(action.url, {
    headers: {
      "next-action": action.id,
      "content-type": "text/plain;charset=UTF-8",
      accept: "text/x-component",
    },
    data: JSON.stringify(args),
  });
  return { status: response.status(), body: await response.text() };
}
