"use client";

import { cn } from "@/lib/utils";

export type StateTab<Id extends string> = { id: Id; label: string };

type Props<Id extends string> = {
  label: string;
  tabs: readonly StateTab<Id>[];
  active: Id;
  onChange: (id: Id) => void;
};

/** Big tabs that switch what is on screen without leaving the page (the content stays in memory). */
export function StateTabs<Id extends string>({ label, tabs, active, onChange }: Props<Id>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className="grid gap-1 rounded-2xl bg-muted p-1"
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === active}
          onClick={() => onChange(tab.id)}
          className={cn(
            "flex min-h-12 items-center justify-center rounded-xl px-3 text-lg font-semibold",
            tab.id === active ? "bg-primary text-primary-foreground" : "text-muted-foreground",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
