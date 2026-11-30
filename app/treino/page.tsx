import { redirect } from "next/navigation";
import { LeaveGuard } from "@/components/system/leave-guard";
import { WorkoutMode } from "@/components/workout/workout-mode";
import { getSetupState } from "@/server/profile";
import { requireUser } from "@/server/session";
import { getWorkoutScreen } from "@/server/workout-screen";

export const metadata = { title: "Treino" };

export default async function WorkoutPage() {
  const user = await requireUser();
  if ((await getSetupState(user.id)) !== "done") redirect("/configuracao");
  const data = await getWorkoutScreen(user.id);
  if (!data) redirect("/hoje");
  return (
    <>
      <LeaveGuard
        title="Voltar do treino?"
        message="As séries que você já fez ficam salvas. Você pode continuar o treino depois, pela tela Hoje."
      />
      <WorkoutMode data={data} />
    </>
  );
}
