"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { deleteUsersAction, setUsersStatusAction } from "@/server/admin-actions";

type Row = {
  id: string;
  name: string;
  email: string;
  status: "active" | "blocked";
  createdAt: Date;
};

/** Tick one or more people, then choose the action. Your own account has no checkbox. */
export function UserList({ users, currentUserId }: { users: Row[]; currentUserId: string }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  // Ignore ids that no longer exist (e.g. just deleted).
  const chosen = users.filter((u) => selected.includes(u.id));
  const count = chosen.length;

  function toggle(id: string) {
    setConfirmingDelete(false);
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  function run(action: () => Promise<void>) {
    startTransition(async () => {
      await action();
      setSelected([]);
      setConfirmingDelete(false);
    });
  }

  const ids = chosen.map((u) => u.id);

  return (
    <Card>
      <CardTitle>Usuários</CardTitle>
      <ul className="space-y-2" aria-label="Usuários">
        {users.map((u) => {
          const blocked = u.status === "blocked";
          const isSelf = u.id === currentUserId;
          return (
            <li key={u.id} data-testid={`user-${u.email}`}>
              <label
                className={`flex min-h-14 items-center gap-4 rounded-xl p-2 ${isSelf ? "" : "cursor-pointer active:bg-muted"}`}
              >
                {isSelf ? (
                  <span className="size-7 shrink-0" aria-hidden />
                ) : (
                  <input
                    type="checkbox"
                    className="size-7 shrink-0 accent-primary"
                    aria-label={`Selecionar ${u.email}`}
                    checked={selected.includes(u.id)}
                    onChange={() => toggle(u.id)}
                  />
                )}
                <span className="min-w-0">
                  <span className="block font-semibold">
                    {u.name} {isSelf && <span className="text-muted-foreground">(você)</span>}{" "}
                    {blocked && <span className="text-destructive">(bloqueado)</span>}
                  </span>
                  <span className="block truncate text-muted-foreground">{u.email}</span>
                  <span className="block text-sm text-muted-foreground">
                    Cadastro: {formatDate(u.createdAt)}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 space-y-3 border-t pt-4">
        <p className="text-muted-foreground" aria-live="polite">
          {count === 0
            ? "Marque uma ou mais pessoas para bloquear, desbloquear ou excluir."
            : `${count} selecionado${count > 1 ? "s" : ""}.`}
        </p>
        {confirmingDelete ? (
          <div className="space-y-2">
            <p role="alert">
              Excluir {count > 1 ? `${count} pessoas` : chosen[0]?.name} e todos os dados? Não dá
              para desfazer.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="destructive"
                disabled={pending}
                onClick={() => run(() => deleteUsersAction(ids))}
              >
                Confirmar exclusão
              </Button>
              <Button variant="secondary" onClick={() => setConfirmingDelete(false)}>
                Voltar
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            <Button
              variant="secondary"
              disabled={count === 0 || pending}
              onClick={() => run(() => setUsersStatusAction(ids, "blocked"))}
            >
              Bloquear
            </Button>
            <Button
              variant="secondary"
              disabled={count === 0 || pending}
              onClick={() => run(() => setUsersStatusAction(ids, "active"))}
            >
              Desbloquear
            </Button>
            <Button
              variant="destructive"
              disabled={count === 0 || pending}
              onClick={() => setConfirmingDelete(true)}
            >
              Excluir
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
