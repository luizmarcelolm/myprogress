import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { revokeInviteAction } from "@/server/admin-actions";

type Props = { invites: { id: string; expiresAt: Date }[] };

export function PendingInvites({ invites }: Props) {
  return (
    <Card>
      <CardTitle>Convites pendentes</CardTitle>
      {invites.length === 0 ? (
        <p className="text-muted-foreground">Nenhum convite pendente.</p>
      ) : (
        <ul className="space-y-3" aria-label="Convites pendentes">
          {invites.map((invite) => (
            <li key={invite.id} className="flex items-center justify-between gap-3">
              <span>Expira em {formatDateTime(invite.expiresAt)}</span>
              <form action={revokeInviteAction}>
                <input type="hidden" name="id" value={invite.id} />
                <Button type="submit" variant="secondary">
                  Cancelar
                </Button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
