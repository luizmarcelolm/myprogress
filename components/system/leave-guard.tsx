"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  title: string;
  message: string;
  /** Label of the button that really goes back ("Fechar o app" only where Back closes the app). */
  leaveLabel?: string;
};

/**
 * Asks before the Back button (or the Android back gesture) leaves the screen, so a stray tap
 * does not close the app or throw away what was typed.
 *
 * It adds one extra history entry for the screen. Pressing Back removes that entry instead of
 * leaving: the dialog opens and the entry is put back. "Sair" goes back past both entries.
 */
export function LeaveGuard({ title, message, leaveLabel = "Voltar" }: Props) {
  const [open, setOpen] = useState(false);
  const stay = useRef<HTMLButtonElement>(null);
  const armed = useRef(true);

  useEffect(() => {
    armed.current = true;
    // Same URL and same state, so the Next.js router keeps working.
    window.history.pushState(window.history.state, "", window.location.href);

    function onBack() {
      if (!armed.current) return;
      window.history.pushState(window.history.state, "", window.location.href);
      setOpen(true);
    }
    window.addEventListener("popstate", onBack);
    return () => {
      armed.current = false;
      window.removeEventListener("popstate", onBack);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    stay.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function leave() {
    armed.current = false;
    setOpen(false);
    window.history.go(-2); // the guard entry and the screen's own entry
  }

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="leave-title"
        aria-describedby="leave-message"
        className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-6 shadow-2xl"
      >
        <h2 id="leave-title" className="text-2xl font-bold">
          {title}
        </h2>
        <p id="leave-message" className="text-lg text-muted-foreground">
          {message}
        </p>
        <div className="grid gap-3">
          <Button ref={stay} size="full" onClick={() => setOpen(false)}>
            Ficar
          </Button>
          <Button variant="secondary" size="full" onClick={leave}>
            {leaveLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
