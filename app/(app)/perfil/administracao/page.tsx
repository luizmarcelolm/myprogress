import { InviteGenerator } from "@/components/admin/invite-generator";
import { PendingInvites } from "@/components/admin/pending-invites";
import { UserList } from "@/components/admin/user-list";
import { listPendingInvites } from "@/server/invites";
import { requireAdminPage } from "@/server/session";
import { listUsers } from "@/server/users";

export const metadata = { title: "Administração" };

export default async function AdminPage() {
  const admin = await requireAdminPage();
  const [invites, users] = await Promise.all([listPendingInvites(), listUsers()]);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Administração</h1>
      <InviteGenerator />
      <PendingInvites invites={invites} />
      <UserList users={users} currentUserId={admin.id} />
    </div>
  );
}
