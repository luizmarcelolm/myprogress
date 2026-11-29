const TZ = "America/Sao_Paulo";

/** Dates are stored in UTC and shown in São Paulo time. */
export function formatDateTime(date: Date | string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TZ,
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TZ, dateStyle: "short" }).format(
    new Date(date),
  );
}

/** Brazilian number format: 2060 -> "2.060", 8.5 -> "8,5". */
export function formatNumber(value: number, maxDigits = 1, minDigits = 0): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: maxDigits,
    minimumFractionDigits: minDigits,
  }).format(value);
}
