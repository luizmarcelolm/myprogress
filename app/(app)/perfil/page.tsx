import Link from "next/link";
import { LogoutButton } from "@/components/auth/logout-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/server/session";

export const metadata = { title: "Perfil" };

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Perfil</h1>
      <Card>
        <p className="font-semibold">{user.name}</p>
        <p className="text-muted-foreground">{user.email}</p>
      </Card>
      {user.role === "admin" && (
        <Button asChild variant="secondary" size="full">
          <Link href="/perfil/administracao">Administração</Link>
        </Button>
      )}
      <LogoutButton />
    </div>
  );
}
