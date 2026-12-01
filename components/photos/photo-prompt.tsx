"use client";

import { useSyncExternalStore } from "react";
import { Camera } from "lucide-react";
import { PhotoButton } from "@/components/photos/photo-button";
import { Button } from "@/components/ui/button";

export const PHOTO_PROMPT_SKIPPED_KEY = "photo-prompt-skipped";
const KEY = PHOTO_PROMPT_SKIPPED_KEY;
const listeners = new Set<() => void>();
const subscribe = (callback: () => void) => {
  listeners.add(callback);
  return () => listeners.delete(callback);
};
const skippedNow = () => sessionStorage.getItem(KEY) === "1";

/**
 * Asks for the photo of the month whenever the app is opened and the month has none. "Agora não"
 * hides it until the app is opened again (a new session), so it never nags while browsing.
 */
export function PhotoPrompt() {
  const skipped = useSyncExternalStore(subscribe, skippedNow, () => true);
  if (skipped) return null;
  const close = () => {
    sessionStorage.setItem(KEY, "1");
    listeners.forEach((callback) => callback());
  };
  return (
    <div
      data-testid="photo-prompt"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-prompt-title"
        className="w-full max-w-sm space-y-4 rounded-3xl border bg-card p-6 text-center shadow-2xl"
      >
        <span
          aria-hidden
          className="mx-auto flex size-16 items-center justify-center rounded-full bg-primary/15 text-primary"
        >
          <Camera className="size-8" />
        </span>
        <h2 id="photo-prompt-title" className="text-2xl font-bold">
          Foto do mês
        </h2>
        <p className="text-lg text-muted-foreground">
          Tire uma foto de corpo inteiro, em pé, para acompanhar sua evolução em Progresso.
        </p>
        <div className="grid gap-3">
          <PhotoButton onDone={close} />
          <Button variant="secondary" size="full" onClick={close}>
            Agora não
          </Button>
        </div>
      </div>
    </div>
  );
}
