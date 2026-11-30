import { redirect } from "next/navigation";
import { LeaveGuard } from "@/components/system/leave-guard";
import { LogoutButton } from "@/components/auth/logout-button";
import { DietSetup } from "@/components/diet/diet-setup";
import { SetupWizard } from "@/components/profile/setup-wizard";
import { EquipmentSetup } from "@/components/setup/equipment-setup";
import { SetupSummary } from "@/components/setup/setup-summary";
import { computeSuggestion } from "@/server/diet-suggestion";
import { hasEquipmentAnswers } from "@/server/equipment";
import { loadCommonFoods } from "@/server/foods";
import { hasMenu } from "@/server/menus";
import { previewPlan } from "@/server/plan-preview";
import { getProfileInput, getSetupState } from "@/server/profile";
import { requireUser } from "@/server/session";

export const metadata = { title: "Configuração inicial" };

/** First-time setup: steps 1-4 (wizard), 5 (equipment), 6 (current diet), then the summary. */
async function SetupStep({ userId }: { userId: string }) {
  const state = await getSetupState(userId);
  if (state === "done") redirect("/hoje");
  if (state === "none") return <SetupWizard />;

  const [profile, equipmentDone, menuDone] = await Promise.all([
    getProfileInput(userId),
    hasEquipmentAnswers(userId),
    hasMenu(userId),
  ]);
  if (!profile) return <SetupWizard />;
  if (!equipmentDone) {
    return (
      <EquipmentSetup trainingDays={profile.trainingDays} restrictions={profile.restrictions} />
    );
  }
  if (!menuDone) return <DietSetup mode="setup" commonFoods={await loadCommonFoods()} />;

  const [suggestion, plan] = await Promise.all([computeSuggestion(userId), previewPlan(userId)]);
  if (!suggestion || !plan) return <SetupWizard />;
  return (
    <SetupSummary
      goal={profile.goal}
      targets={suggestion.targets}
      days={plan.days}
      note={plan.note}
      adjustment={suggestion.adjustment}
      foods={[...suggestion.foods.values()]}
    />
  );
}

export default async function SetupPage() {
  const user = await requireUser();
  return (
    <main className="mx-auto max-w-md space-y-8 p-5 pb-12">
      <LeaveGuard
        title="Voltar da configuração?"
        message="O que você preencheu nesta etapa ainda não foi salvo e será descartado. Para usar o app, você precisa terminar a configuração."
      />
      <SetupStep userId={user.id} />
      <LogoutButton />
    </main>
  );
}
