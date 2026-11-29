import { redirect } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { SetupWizard } from "@/components/profile/setup-wizard";
import { EquipmentSetup } from "@/components/setup/equipment-setup";
import { computeTargets } from "@/lib/nutrition/targets";
import { ageOn, todayInSaoPaulo } from "@/lib/profile/age";
import { getProfileInput, getSetupState } from "@/server/profile";
import { requireUser } from "@/server/session";

export const metadata = { title: "Configuração inicial" };

export default async function SetupPage() {
  const user = await requireUser();
  const state = await getSetupState(user.id);
  if (state === "done") redirect("/hoje");

  const profile = state === "equipment" ? await getProfileInput(user.id) : null;
  const targets = profile
    ? computeTargets({ ...profile, age: ageOn(profile.birthDate, todayInSaoPaulo()) })
    : null;

  return (
    <main className="mx-auto max-w-md space-y-8 p-5 pb-12">
      {profile && targets ? (
        <EquipmentSetup
          trainingDays={profile.trainingDays}
          restrictions={profile.restrictions}
          goal={profile.goal}
          kcal={targets.kcal}
          proteinG={targets.proteinG}
        />
      ) : (
        <SetupWizard />
      )}
      <LogoutButton />
    </main>
  );
}
