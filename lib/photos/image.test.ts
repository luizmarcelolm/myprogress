import { describe, expect, it } from "vitest";
import { detectMime, fitWithin } from "./image";

describe("fitWithin", () => {
  it("shrinks the longest side and keeps the proportion", () => {
    expect(fitWithin(3000, 4000)).toEqual({ width: 810, height: 1080 });
    expect(fitWithin(4000, 3000)).toEqual({ width: 1080, height: 810 });
  });
  it("never enlarges", () => expect(fitWithin(500, 700)).toEqual({ width: 500, height: 700 }));
});

describe("detectMime", () => {
  const bytes = (...v: number[]) => new Uint8Array(v);
  it("knows JPEG, PNG and WebP", () => {
    expect(detectMime(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(detectMime(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    const webp = [0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50];
    expect(detectMime(bytes(...webp))).toBe("image/webp");
  });
  it("refuses anything else", () => {
    expect(detectMime(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(detectMime(bytes())).toBeNull();
  });
});
