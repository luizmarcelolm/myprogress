import { redirect } from "next/navigation";
import { AcceptSuggestion } from "@/components/diet/accept-suggestion";
import { SuggestionView } from "@/components/diet/suggestion-view";
import { computeSuggestion } from "@/server/diet-suggestion";
import { requireUser } from "@/server/session";

export const metadata = { title: "Ajuste do cardápio" };

/** The suggested menu and what changed; the person decides (docs/escopo.md, principle 4). */
export default async function AdjustmentPage() {
  const user = await requireUser();
  const suggestion = await computeSuggestion(user.id);
  if (!suggestion) redirect("/plano");
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Ajuste do cardápio</h1>
      <SuggestionView
        adjustment={suggestion.adjustment}
        foods={suggestion.foods}
        targets={suggestion.targets}
      />
      <AcceptSuggestion hasChanges={suggestion.adjustment.changes.length > 0} />
    </div>
  );
}
