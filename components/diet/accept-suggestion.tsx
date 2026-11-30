"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/lib/use-hydrated";
import { acceptSuggestionAction } from "@/server/diet-actions";

/** Use the suggested menu or keep the one the person registered. */
export function AcceptSuggestion({ hasChanges }: { hasChanges: boolean }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function accept() {
    startTransition(async () => {
      const result = await acceptSuggestionAction();
      if ("error" in result) return setError(result.error);
      router.push("/plano?aba=cardapio");
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {hasChanges && (
        <Button size="full" disabled={!hydrated || pending} onClick={accept}>
          Usar cardápio sugerido
        </Button>
      )}
      <Button
        size="full"
        variant="secondary"
        disabled={!hydrated || pending}
        onClick={() => router.push("/plano?aba=cardapio")}
      >
        {hasChanges ? "Manter o meu" : "Voltar para o Plano"}
      </Button>
    </div>
  );
}
