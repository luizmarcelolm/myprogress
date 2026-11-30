import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  title: ReactNode;
  /** One short line under the title. */
  summary?: ReactNode;
  /** A status or button beside the title (e.g. the meal's "Pendente" / "✓ Comi"). */
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  "data-testid"?: string;
  "data-status"?: string;
};

/** A card that is always open: title, optional summary line and action, then its content. */
export function SectionCard({ title, summary, action, children, className, ...rest }: Props) {
  return (
    <div
      className={cn("rounded-2xl border bg-card text-card-foreground", className)}
      data-testid={rest["data-testid"]}
      data-status={rest["data-status"]}
    >
      <div className="flex items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold leading-tight" data-testid="card-title">
            {title}
          </h2>
          {summary && <p className="text-sm leading-tight text-muted-foreground">{summary}</p>}
        </div>
        {action}
      </div>
      {children && <div className="space-y-3 px-4 pb-4">{children}</div>}
    </div>
  );
}
