import Image from "next/image";
import { CollapsibleCard } from "@/components/ui/collapsible-card";
import { exerciseImage } from "@/lib/training/images";

export type PlanDayItem = {
  slug: string;
  namePt: string;
  sets: number;
  repMin: number;
  repMax: number;
  substituteForName: string | null;
};
export type PlanDayItems = { name: string; exercises: PlanDayItem[] };

/** The week of training: day -> exercises with photo, sets x repetitions and substitutions. */
export function PlanDays({ days }: { days: PlanDayItems[] }) {
  return (
    <div className="space-y-2">
      {days.map((day, index) => (
        <CollapsibleCard
          key={`${day.name}-${index}`}
          data-testid="plan-day"
          title={`${index + 1}. ${day.name}`}
          summary={`${day.exercises.length} exercícios`}
        >
          <ul className="space-y-3" aria-label={day.name}>
            {day.exercises.map((e, position) => (
              <li
                key={`${e.slug}-${position}`}
                className="flex items-center gap-3"
                data-testid="plan-exercise"
              >
                <Image
                  src={exerciseImage(e.slug, 0)}
                  alt={e.namePt}
                  width={96}
                  height={64}
                  sizes="96px"
                  className="h-16 w-24 shrink-0 rounded-lg bg-muted object-cover"
                />
                <div className="min-w-0">
                  <p className="font-semibold">{e.namePt}</p>
                  <p className="text-muted-foreground">
                    {e.sets} × {e.repMin}–{e.repMax}
                  </p>
                  {e.substituteForName && (
                    <p className="text-sm text-muted-foreground">
                      Substitui: {e.substituteForName}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </CollapsibleCard>
      ))}
    </div>
  );
}
