"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  const [query, setQuery] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  // Search by name or e-mail, ignoring case and accents.
  const norm = (text: string) =>
    text
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLowerCase();
  const needle = norm(query.trim());
  const visible = users.filter((u) => !needle || norm(`${u.name} ${u.email}`).includes(needle));

  // Only people on screen count, so an action never reaches someone the search is hiding.
  const chosen = visible.filter((u) => selected.includes(u.id));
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
    <Card className="space-y-3">
      <CardTitle className="mb-0">Usuários</CardTitle>
      <div>
        <Label htmlFor="user-search" className="sr-only">
          Buscar por nome ou e-mail
        </Label>
        <Input
          id="user-search"
          type="search"
          placeholder="Buscar por nome ou e-mail"
          autoComplete="off"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <ul className="space-y-2" aria-label="Usuários">
        {visible.length === 0 && (
          <li className="text-muted-foreground" data-testid="no-users">
            Ninguém encontrado.
          </li>
        )}
        {visible.map((u) => {
          const blocked = u.status === "blocked";
          const isSelf = u.id === currentUserId;
          const on = selected.includes(u.id);
          return (
            <li key={u.id} data-testid={`user-${u.email}`}>
              <label
                className={`flex min-h-16 items-center gap-4 rounded-2xl border p-3 ${on ? "border-primary bg-primary/10" : "bg-background/40"} ${isSelf ? "" : "cursor-pointer active:bg-muted"}`}
              >
                {isSelf ? (
                  <span className="size-7 shrink-0" aria-hidden />
                ) : (
                  <input
                    type="checkbox"
                    className="size-7 shrink-0 accent-primary"
                    aria-label={`Selecionar ${u.email}`}
                    checked={on}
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

      <div className="space-y-3 border-t pt-4">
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
