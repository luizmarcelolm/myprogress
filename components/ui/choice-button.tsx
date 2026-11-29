import * as React from "react";
import { cn } from "@/lib/utils";

/** Big toggle for one-tap choices. Announced as pressed/not pressed. */
export function ChoiceButton({
  selected,
  className,
  children,
  ...props
}: React.ComponentProps<"button"> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "min-h-14 w-full rounded-xl border-2 px-4 py-2 text-left text-lg font-semibold transition-colors",
        selected ? "border-primary bg-primary/15" : "border-border bg-card",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
