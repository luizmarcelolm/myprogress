"use client";

import { useRef } from "react";
import { Camera } from "lucide-react";
import { usePhotoUpload } from "@/components/photos/use-photo-upload";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/lib/use-hydrated";

type Props = {
  label: string;
  variant?: "default" | "secondary";
  onDone?: () => void;
};

/** One big button that opens the camera/gallery and sends the chosen photo. */
export function PhotoButton({ label, variant = "default", onDone }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const hydrated = useHydrated();
  const { busy, error, upload } = usePhotoUpload(onDone);
  return (
    <div className="space-y-2">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-label="Escolher foto"
        data-testid="photo-input"
        onChange={(event) => {
          void upload(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <Button
        size="full"
        variant={variant}
        disabled={!hydrated || busy}
        onClick={() => input.current?.click()}
      >
        <Camera aria-hidden className="size-5" />
        {busy ? "Enviando…" : label}
      </Button>
      {error && (
        <p role="alert" className="text-center text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
