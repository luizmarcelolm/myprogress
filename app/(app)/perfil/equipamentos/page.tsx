import { EquipmentSettings } from "@/components/profile/equipment-settings";
import { LeaveGuard } from "@/components/system/leave-guard";
import { getEquipmentAnswers } from "@/server/equipment";
import { requireUser } from "@/server/session";

export const metadata = { title: "Equipamentos da academia" };

export default async function EquipmentPage() {
  const user = await requireUser();
  const answers = await getEquipmentAnswers(user.id);
  return (
    <div className="space-y-4">
      <LeaveGuard
        title="Voltar sem salvar?"
        message="As mudanças só valem depois de tocar em Salvar equipamentos. Se voltar agora, elas serão descartadas."
      />
      <h1 className="text-3xl font-bold">Equipamentos da academia</h1>
      <p className="text-muted-foreground">
        A academia ganhou ou perdeu algum aparelho? Marque o que ela tem hoje. Ao salvar, o treino é
        remontado: onde o aparelho existe, volta o exercício original; onde não existe, entra um
        substituto. Seu histórico de cargas e a sequência de treinos continuam.
      </p>
      <EquipmentSettings initial={answers} />
    </div>
  );
}
