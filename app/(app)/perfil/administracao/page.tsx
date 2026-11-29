import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { countOpenErrors } from "@/server/errors";
import { InviteGenerator } from "@/components/admin/invite-generator";
import { PendingInvites } from "@/components/admin/pending-invites";
import { UserList } from "@/components/admin/user-list";
import { listPendingInvites } from "@/server/invites";
import { requireAdminPage } from "@/server/session";
import { listUsers } from "@/server/users";

export const metadata = { title: "Administração" };

export default async function AdminPage() {
  const admin = await requireAdminPage();
  const [invites, users, openErrors] = await Promise.all([
    listPendingInvites(),
    listUsers(),
    countOpenErrors(),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Administração</h1>
      <InviteGenerator />
      <PendingInvites invites={invites} />
      <UserList users={users} currentUserId={admin.id} />
      <Card className="space-y-3" data-testid="system-card">
        <CardTitle className="mb-0">Sistema</CardTitle>
        <Button asChild variant="secondary" size="full">
          <Link href="/perfil/administracao/erros">Erros do sistema ({openErrors})</Link>
        </Button>
        <Button asChild variant="secondary" size="full">
          <a href="/api/admin/backup" download>
            Baixar backup
          </a>
        </Button>
        <p className="text-sm text-muted-foreground">
          O backup é um arquivo com todos os dados do app (sem senhas nem sessões). Guarde no
          computador, por exemplo uma vez por mês.
        </p>
      </Card>
    </div>
  );
}
