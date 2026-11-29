"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useHydrated } from "@/lib/use-hydrated";
import { createInviteAction, type InviteResult } from "@/server/admin-actions";

export function InviteGenerator() {
  const [result, setResult] = useState<InviteResult>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();
  const hydrated = useHydrated();

  function generate() {
    setCopied(false);
    startTransition(async () => setResult(await createInviteAction()));
  }

  async function copy(link: string) {
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  async function share(link: string) {
    const text = `Seu convite para o app (vale por 24 horas): ${link}`;
    if (navigator.share) {
      await navigator.share({ text }).catch(() => undefined);
    } else {
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    }
  }

  return (
    <Card>
      <CardTitle>Gerar convite</CardTitle>
      <Button size="full" onClick={generate} disabled={pending || !hydrated}>
        {pending ? "Gerando..." : "Gerar convite"}
      </Button>
      {result && "error" in result && (
        <p role="alert" className="mt-3 text-destructive">
          {result.error}
        </p>
      )}
      {result && "link" in result && (
        <div className="mt-4 space-y-3">
          <p className="text-muted-foreground">Link de uso único. Vale por 24 horas.</p>
          <Input
            readOnly
            aria-label="Link do convite"
            value={result.link}
            data-testid="invite-link"
          />
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => copy(result.link)}>
              {copied ? "Copiado!" : "Copiar link"}
            </Button>
            <Button variant="secondary" onClick={() => share(result.link)}>
              Compartilhar
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
