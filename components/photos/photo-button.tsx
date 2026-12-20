"use client";

import { useRef } from "react";
import { Camera, Images } from "lucide-react";
import { usePhotoUpload } from "@/components/photos/use-photo-upload";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/lib/use-hydrated";

type Props = {
  /** Shown above the two buttons, e.g. "Trocar a foto de Novembro". */
  title?: string;
  variant?: "default" | "secondary";
  /** A month ("YYYY-MM") whose photo is being replaced; empty = this month's photo. */
  month?: string;
  onDone?: () => void;
};

/** Two big buttons: take a photo with the camera, or pick one from the phone's gallery. */
export function PhotoButton({ title, variant = "default", month, onDone }: Props) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const hydrated = useHydrated();
  const { busy, error, upload } = usePhotoUpload(onDone, month);
  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    void upload(event.target.files?.[0]);
    event.target.value = "";
  };
  // The file inputs stay hidden (no duplicate controls for screen readers, no tiny touch
  // targets): the "Câmera" and "Galeria" buttons open them.
  return (
    <div className="space-y-2">
      {title && <p className="text-center text-sm text-muted-foreground">{title}</p>}
      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        aria-label="Tirar foto com a câmera"
        data-testid="photo-input-camera"
        onChange={onChange}
      />
      <input
        ref={gallery}
        type="file"
        accept="image/*"
        hidden
        aria-label="Escolher foto da galeria"
        data-testid="photo-input"
        onChange={onChange}
      />
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant={variant}
          disabled={!hydrated || busy}
          onClick={() => camera.current?.click()}
        >
          <Camera aria-hidden className="size-5" />
          {busy ? "Enviando…" : "Câmera"}
        </Button>
        <Button
          variant="secondary"
          disabled={!hydrated || busy}
          onClick={() => gallery.current?.click()}
        >
          <Images aria-hidden className="size-5" />
          Galeria
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-center text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
