"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NoticeDialog } from "@/components/ui/notice-dialog";
import { deletePhotoAction } from "@/server/photo-prefs-actions";

type Props = { id: string; monthLabel: string; onDeleted: () => void };

/** "Excluir foto" with a confirmation; the month is left without a photo. */
export function DeletePhotoButton({ id, monthLabel, onDeleted }: Props) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await deletePhotoAction(id);
      setAsking(false);
      if ("error" in result) return setError(result.error);
      onDeleted();
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <Button variant="ghost" size="full" disabled={pending} onClick={() => setAsking(true)}>
        <Trash2 aria-hidden className="size-5" />
        Excluir esta foto
      </Button>
      {error && (
        <p role="alert" className="text-center text-destructive">
          {error}
        </p>
      )}
      {asking && (
        <NoticeDialog
          icon={<Trash2 className="size-9" />}
          title="Excluir a foto?"
          primaryLabel="Manter a foto"
          onPrimary={() => setAsking(false)}
          secondaryLabel="Excluir foto"
          onSecondary={remove}
        >
          A foto de {monthLabel} será apagada e esse mês ficará sem foto.
        </NoticeDialog>
      )}
    </div>
  );
}
