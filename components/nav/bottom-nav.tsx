"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartLine, ClipboardList, House, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/hoje", label: "Hoje", Icon: House },
  { href: "/progresso", label: "Progresso", Icon: ChartLine },
  { href: "/plano", label: "Plano", Icon: ClipboardList },
  { href: "/perfil", label: "Perfil", Icon: User },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-4 border-t bg-card pb-[env(safe-area-inset-bottom)]"
    >
      {TABS.map(({ href, label, Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-16 flex-col items-center justify-center gap-1 text-sm font-medium",
              active ? "text-primary" : "text-muted-foreground",
            )}
          >
            <Icon aria-hidden className="size-6" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
