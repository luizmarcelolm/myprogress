"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { exerciseImage, IMAGE_HEIGHT, IMAGE_WIDTH } from "@/lib/training/images";

type Props = {
  seconds: number;
  /** Set when the exercise is finished: shows what comes next, with its photo. */
  next: { slug: string; namePt: string } | null;
  onDone: () => void;
};

const mmss = (total: number) => `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;

/** Rest countdown. Based on the clock, so it stays right even if the phone throttles the page. */
export function RestScreen({ seconds, next, onDone }: Props) {
  const [endsAt] = useState(() => Date.now() + seconds * 1000);
  const [left, setLeft] = useState(seconds);
  const finished = useRef(false);

  useEffect(() => {
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(remaining);
      if (remaining === 0 && !finished.current) {
        finished.current = true;
        navigator.vibrate?.([300, 150, 300]);
        onDone();
      }
    };
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [endsAt, onDone]);

  return (
    <div className="flex flex-col items-center gap-6 py-6 text-center" data-testid="rest-screen">
      <p className="text-xl text-muted-foreground">Descanso</p>
      <p className="text-7xl font-bold tabular-nums" aria-live="off" data-testid="rest-timer">
        {mmss(left)}
      </p>
      {next && (
        <div className="w-full space-y-2" data-testid="next-exercise">
          <p className="text-xl font-semibold">Próximo: {next.namePt}</p>
          <Image
            src={exerciseImage(next.slug, 0)}
            alt={next.namePt}
            width={IMAGE_WIDTH}
            height={IMAGE_HEIGHT}
            sizes="(max-width: 640px) 100vw, 480px"
            priority
            className="h-auto w-full rounded-xl bg-muted"
          />
        </div>
      )}
      <Button
        size="full"
        variant="secondary"
        onClick={() => {
          finished.current = true;
          onDone();
        }}
      >
        Pular descanso
      </Button>
    </div>
  );
}
