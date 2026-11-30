"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  icon?: ReactNode;
  title: string;
  children: ReactNode;
  /** The main button; it also closes the notice. */
  primaryLabel: string;
  onPrimary: () => void;
  /** A smaller second choice, for people who know better than the notice. */
  secondaryLabel?: string;
  onSecondary?: () => void;
};

/** A centered notice card over a dimmed screen: icon, short title, one or two sentences, big buttons. */
export function NoticeDialog({
  icon,
  title,
  children,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
}: Props) {
  const titleId = useId();
  const messageId = useId();
  const primary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    primary.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onPrimary();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onPrimary]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
        className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-6 text-center shadow-2xl"
      >
        {icon && (
          <span
            aria-hidden
            className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/15 text-primary"
          >
            {icon}
          </span>
        )}
        <h2 id={titleId} className="text-2xl font-bold">
          {title}
        </h2>
        <div id={messageId} className="text-lg text-muted-foreground">
          {children}
        </div>
        <div className="grid gap-3">
          <Button ref={primary} size="full" onClick={onPrimary}>
            {primaryLabel}
          </Button>
          {secondaryLabel && onSecondary && (
            <Button variant="secondary" size="full" onClick={onSecondary}>
              {secondaryLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
