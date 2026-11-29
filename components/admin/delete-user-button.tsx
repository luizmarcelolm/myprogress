"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { deleteUserAction } from "@/server/admin-actions";

/** Two-step delete: the first tap only asks for confirmation. */
export function DeleteUserButton({ userId, name }: { userId: string; name: string }) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <Button type="button" variant="destructive" onClick={() => setConfirming(true)}>
        Excluir
      </Button>
    );
  }
  return (
    <form action={deleteUserAction} className="w-full space-y-2">
      <input type="hidden" name="id" value={userId} />
      <p role="alert">Excluir {name} e todos os dados dessa pessoa? Não dá para desfazer.</p>
      <div className="grid grid-cols-2 gap-3">
        <Button type="submit" variant="destructive">
          Confirmar exclusão
        </Button>
        <Button type="button" variant="secondary" onClick={() => setConfirming(false)}>
          Voltar
        </Button>
      </div>
    </form>
  );
}
