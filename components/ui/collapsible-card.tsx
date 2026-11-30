"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  title: ReactNode;
  /** One short line shown even when closed. */
  summary?: ReactNode;
  /** Something that must stay one tap away while closed (a button such as "✓ Comi"). */
  action?: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  /** Controlled mode: the parent decides (e.g. keeps it open while editing). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  "data-testid"?: string;
  "data-status"?: string;
};

/**
 * A card that shows a title and one summary line, and opens to show the rest.
 * The header is one big touch target; the action (if any) sits beside it.
 */
export function CollapsibleCard({
  title,
  summary,
  action,
  children,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  className,
  ...rest
}: Props) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const open = controlledOpen ?? innerOpen;
  const bodyId = useId();

  function toggle() {
    const next = !open;
    setInnerOpen(next);
    onOpenChange?.(next);
  }

  return (
    <div
      className={cn("rounded-2xl border bg-card text-card-foreground", className)}
      data-testid={rest["data-testid"]}
      data-status={rest["data-status"]}
    >
      <div className="flex items-center gap-2 pr-3">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={bodyId}
          onClick={toggle}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-2xl py-2 pl-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="min-w-0 flex-1">
            <span
              className="block truncate text-lg font-bold leading-tight"
              data-testid="card-title"
            >
              {title}
            </span>
            {summary && (
              <span className="block truncate text-sm leading-tight text-muted-foreground">
                {summary}
              </span>
            )}
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              "size-6 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
          />
        </button>
        {action}
      </div>
      <div id={bodyId} hidden={!open} className="space-y-3 px-4 pb-4">
        {open && children}
      </div>
    </div>
  );
}
