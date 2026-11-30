import { LeaveGuard } from "@/components/system/leave-guard";
import { DietSetup } from "@/components/diet/diet-setup";
import { MEALS } from "@/lib/nutrition/foods";
import { loadCommonFoods, loadFoods } from "@/server/foods";
import { getCurrentMenu } from "@/server/menus";
import { requireUser } from "@/server/session";

export const metadata = { title: "Refazer cardápio" };

/** Registers the diet again (same screens as the setup); then the app suggests adjustments. */
export default async function RedoMenuPage() {
  const user = await requireUser();
  const [current, commonFoods] = await Promise.all([getCurrentMenu(user.id), loadCommonFoods()]);
  const used = current
    ? await loadFoods(MEALS.flatMap((m) => current.menu[m].map((i) => i.foodId)))
    : [];
  return (
    <>
      <LeaveGuard
        title="Voltar sem salvar?"
        message="O cardápio que você está registrando só vale depois de salvar. Se voltar agora, ele será descartado."
      />
      <DietSetup
        mode="redo"
        commonFoods={commonFoods}
        initialFoods={used}
        initialMenu={current?.menu}
      />
    </>
  );
}
