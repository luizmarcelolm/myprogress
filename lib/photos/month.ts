/** Month key of a day: "2026-12-01" -> "2026-12". Progress photos are one per calendar month. */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

const MONTHS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** "2026-12" -> "Dezembro de 2026". */
export function monthLabel(month: string): string {
  const name = MONTHS[Number(month.slice(5, 7)) - 1] ?? "";
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} de ${month.slice(0, 4)}`;
}

/** "2026-12-01" -> "01/12/2026". */
export function photoDateLabel(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
}

/**
 * The popup asks for a photo while the current month has none, unless the person asked not to be
 * reminded this month. The silence ends by itself when the month turns.
 */
export function needsMonthlyPhoto(
  photoMonths: readonly string[],
  today: string,
  mutedMonth: string | null = null,
): boolean {
  const month = monthOf(today);
  return !photoMonths.includes(month) && mutedMonth !== month;
}
