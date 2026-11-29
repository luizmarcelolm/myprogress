import Link from "next/link";
import { LogoutButton } from "@/components/auth/logout-button";
import { TargetSummary } from "@/components/profile/target-summary";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { computeTargets } from "@/lib/nutrition/targets";
import { ageOn, todayInSaoPaulo } from "@/lib/profile/age";
import { getProfileInput } from "@/server/profile";
import { requireUser } from "@/server/session";

export const metadata = { title: "Perfil" };

export default async function ProfilePage() {
  const user = await requireUser();
  const profile = await getProfileInput(user.id);
  const targets = profile
    ? computeTargets({ ...profile, age: ageOn(profile.birthDate, todayInSaoPaulo()) })
    : null;
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Perfil</h1>
      <Card>
        <p className="font-semibold">{user.name}</p>
        <p className="text-muted-foreground">{user.email}</p>
      </Card>
      {profile && targets && (
        <TargetSummary goal={profile.goal} kcal={targets.kcal} proteinG={targets.proteinG} />
      )}
      <Button asChild variant="secondary" size="full">
        <Link href="/perfil/dados">Editar dados</Link>
      </Button>
      {user.role === "admin" && (
        <Button asChild variant="secondary" size="full">
          <Link href="/perfil/administracao">Administração</Link>
        </Button>
      )}
      <LogoutButton />
    </div>
  );
}
