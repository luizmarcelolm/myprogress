import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { DeleteUserButton } from "@/components/admin/delete-user-button";
import { formatDate } from "@/lib/format";
import { setUserStatusAction } from "@/server/admin-actions";

type Row = {
  id: string;
  name: string;
  email: string;
  status: "active" | "blocked";
  createdAt: Date;
};

export function UserList({ users, currentUserId }: { users: Row[]; currentUserId: string }) {
  return (
    <Card>
      <CardTitle>Usuários</CardTitle>
      <ul className="space-y-5" aria-label="Usuários">
        {users.map((u) => {
          const blocked = u.status === "blocked";
          return (
            <li key={u.id} className="space-y-2" data-testid={`user-${u.email}`}>
              <div>
                <p className="font-semibold">
                  {u.name} {blocked && <span className="text-destructive">(bloqueado)</span>}
                </p>
                <p className="text-muted-foreground">{u.email}</p>
                <p className="text-sm text-muted-foreground">Cadastro: {formatDate(u.createdAt)}</p>
              </div>
              {u.id !== currentUserId && (
                <div className="flex flex-wrap gap-3">
                  <form action={setUserStatusAction}>
                    <input type="hidden" name="id" value={u.id} />
                    <input type="hidden" name="status" value={blocked ? "active" : "blocked"} />
                    <Button type="submit" variant="secondary">
                      {blocked ? "Desbloquear" : "Bloquear"}
                    </Button>
                  </form>
                  <DeleteUserButton userId={u.id} name={u.name} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
