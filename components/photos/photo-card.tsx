"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DeletePhotoButton } from "@/components/photos/delete-photo-button";
import { PhotoButton } from "@/components/photos/photo-button";
import { SectionCard } from "@/components/ui/section-card";
import { monthLabel, photoDateLabel } from "@/lib/photos/month";
import type { PhotoItem } from "@/server/photos";

type Props = {
  /** Newest first. */
  photos: PhotoItem[];
  /** The current month already has a photo. */
  hasThisMonth: boolean;
};

const SWIPE_PX = 50;

/** Monthly photos: date on top, arrows/swipe between photos, a month dropdown (opens on the latest). */
export function PhotoCard({ photos, hasThisMonth }: Props) {
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const current = photos[index];
  const go = (to: number) => setIndex(Math.min(photos.length - 1, Math.max(0, to)));

  return (
    <SectionCard
      data-testid="photo-section"
      title="Fotos do mês"
      summary={current ? undefined : "Ainda sem fotos"}
    >
      {current ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xl font-bold" data-testid="photo-date">
              {photoDateLabel(current.takenOn)}
            </p>
            <label className="sr-only" htmlFor="photo-month">
              Mês da foto
            </label>
            <select
              id="photo-month"
              value={index}
              onChange={(event) => go(Number(event.target.value))}
              className="min-h-12 rounded-xl border bg-background px-3 text-base"
            >
              {photos.map((photo, i) => (
                <option key={photo.id} value={i}>
                  {monthLabel(photo.month)}
                </option>
              ))}
            </select>
          </div>
          <div
            className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-muted"
            onTouchStart={(event) => {
              touchX.current = event.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(event) => {
              const start = touchX.current;
              const end = event.changedTouches[0]?.clientX;
              touchX.current = null;
              if (start === null || end === undefined || Math.abs(end - start) < SWIPE_PX) return;
              go(index + (end < start ? -1 : 1));
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- private photo served by our own route */}
            <img
              key={current.id}
              src={`/api/progresso/foto/${current.id}`}
              alt={`Foto de ${monthLabel(current.month)}`}
              className="size-full object-cover"
              data-testid="photo-image"
            />
            <ArrowButton
              side="left"
              label="Foto anterior"
              disabled={index >= photos.length - 1}
              onClick={() => go(index + 1)}
            />
            <ArrowButton
              side="right"
              label="Próxima foto"
              disabled={index <= 0}
              onClick={() => go(index - 1)}
            />
          </div>
        </>
      ) : (
        <p className="text-muted-foreground">
          Envie a primeira foto para ver sua evolução mês a mês.
        </p>
      )}
      {!hasThisMonth && (
        <PhotoButton title="Adicionar a foto deste mês" onDone={() => setIndex(0)} />
      )}
      {current && (
        <PhotoButton
          key={current.id}
          title={`Trocar a foto de ${monthLabel(current.month)}`}
          variant="secondary"
          month={current.month}
        />
      )}
      {current && (
        <DeletePhotoButton
          key={`del-${current.id}`}
          id={current.id}
          monthLabel={monthLabel(current.month)}
          onDeleted={() => setIndex(0)}
        />
      )}
    </SectionCard>
  );
}

function ArrowButton({
  side,
  label,
  disabled,
  onClick,
}: {
  side: "left" | "right";
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`absolute top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white disabled:opacity-30 ${side === "left" ? "left-2" : "right-2"}`}
    >
      <Icon aria-hidden className="size-7" />
    </button>
  );
}
