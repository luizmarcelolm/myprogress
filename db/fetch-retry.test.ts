import { describe, expect, it, vi } from "vitest";
import { isConnectPhaseError, withConnectRetry } from "./fetch-retry";

const connectError = () => new TypeError("fetch failed", { cause: { code: "ETIMEDOUT" } });
const ok = () => new Response("ok");

describe("isConnectPhaseError", () => {
  it("accepts connection-phase failures only", () => {
    expect(isConnectPhaseError(connectError())).toBe(true);
    expect(
      isConnectPhaseError(
        new TypeError("fetch failed", { cause: { errors: [{ code: "ENOTFOUND" }] } }),
      ),
    ).toBe(true);
    expect(
      isConnectPhaseError(new TypeError("fetch failed", { cause: { code: "ECONNRESET" } })),
    ).toBe(false);
    expect(isConnectPhaseError(new Error("boom"))).toBe(false);
  });
});

describe("withConnectRetry", () => {
  it("retries a connection failure and then succeeds", async () => {
    const fetchFn = vi.fn().mockRejectedValueOnce(connectError()).mockResolvedValueOnce(ok());
    const response = await withConnectRetry(fetchFn, 3, 1)("https://x");
    expect(await response.text()).toBe("ok");
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });
  it("gives up after the attempts", async () => {
    const fetchFn = vi.fn().mockRejectedValue(connectError());
    await expect(withConnectRetry(fetchFn, 3, 1)("https://x")).rejects.toThrow("fetch failed");
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });
  it("never retries other errors", async () => {
    const fetchFn = vi
      .fn()
      .mockRejectedValue(new TypeError("fetch failed", { cause: { code: "ECONNRESET" } }));
    await expect(withConnectRetry(fetchFn, 3, 1)("https://x")).rejects.toThrow();
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});
