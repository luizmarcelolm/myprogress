/** The phone shrinks the photo to this longest side before sending (keeps ~150 KB per photo). */
export const PHOTO_MAX_SIDE = 1080;
/** Hard limit the server accepts, after shrinking. */
export const PHOTO_MAX_BYTES = 800 * 1024;

/** Size that fits inside `max` on the longest side, keeping the proportion; never enlarges. */
export function fitWithin(width: number, height: number, max: number = PHOTO_MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export type PhotoMime = "image/jpeg" | "image/webp" | "image/png";

/** The real type of the file by its first bytes (the name and declared type are not trusted). */
export function detectMime(bytes: Uint8Array): PhotoMime | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") {
    return "image/webp";
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && ascii(1, 4) === "PNG") return "image/png";
  return null;
}
