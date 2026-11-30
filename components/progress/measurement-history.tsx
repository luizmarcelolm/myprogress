import { formatNumber } from "@/lib/format";
import type { MeasurementRow } from "@/server/weigh-in";

const dayMonth = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** The latest registered days; tapping one loads it into the form so it can be corrected. */
export function MeasurementHistory({
  rows,
  selected,
  onPick,
}: {
  rows: MeasurementRow[];
  selected: string;
  onPick: (row: MeasurementRow) => void;
}) {
  if (rows.length === 0) {
    return <p className="text-muted-foreground">Nenhuma medida registrada ainda.</p>;
  }
  return (
    <div className="space-y-2">
      <p className="text-base font-semibold">Últimas medidas</p>
      <ul className="space-y-1" data-testid="measurement-history">
        {rows.map((row) => (
          <li key={row.date}>
            <button
              type="button"
              aria-pressed={row.date === selected}
              onClick={() => onPick(row)}
              className={`flex min-h-12 w-full items-center justify-between rounded-xl border px-4 text-left ${
                row.date === selected ? "border-primary bg-primary/15" : "bg-card"
              }`}
            >
              <span className="font-semibold">{dayMonth(row.date)}</span>
              <span>
                {formatNumber(row.weightKg, 1)} kg
                {row.waistCm !== null && ` · cintura ${formatNumber(row.waistCm, 1)} cm`}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground">Toque em um dia para corrigir.</p>
    </div>
  );
}
