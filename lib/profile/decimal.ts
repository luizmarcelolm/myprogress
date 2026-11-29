/** Parses what people type on a Brazilian keyboard: "65,4", "65.4" or " 65 ". NaN when invalid. */
export function parseDecimal(text: string): number {
  const normalized = text.trim().replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(normalized)) return Number.NaN;
  return Number(normalized);
}
