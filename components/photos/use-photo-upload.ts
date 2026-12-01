"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { compressPhoto } from "@/components/photos/compress-photo";
import { savePhotoAction } from "@/server/photo-actions";

/** Picks the file, shrinks it, sends it. `onDone` runs after the photo was saved. */
export function usePhotoUpload(onDone?: () => void, month?: string) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function upload(file: File | undefined) {
    if (!file) return;
    setError(null);
    setBusy(true);
    try {
      const small = await compressPhoto(file);
      const form = new FormData();
      form.set("photo", small);
      if (month) form.set("month", month);
      const result = await savePhotoAction(form);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      onDone?.();
      startTransition(() => router.refresh());
    } catch {
      setError("Não consegui ler essa foto. Tente outra.");
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, upload };
}
