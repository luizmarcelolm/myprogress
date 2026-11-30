import Link from "next/link";
import { cn } from "@/lib/utils";

export type TabLink = { href: string; label: string; active: boolean };

/** Two or three big tabs that are real links, so the back button and reloads keep the tab. */
export function TabLinks({ tabs, label }: { tabs: TabLink[]; label: string }) {
  return (
    <nav
      aria-label={label}
      className="grid gap-1 rounded-2xl bg-muted p-1"
      style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
    >
      {tabs.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          replace
          scroll={false}
          aria-current={tab.active ? "page" : undefined}
          className={cn(
            "flex min-h-12 items-center justify-center rounded-xl px-3 text-lg font-semibold",
            tab.active ? "bg-primary text-primary-foreground" : "text-muted-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
