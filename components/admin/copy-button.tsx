"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/** Copies the technical detail of an error, to paste where the fix is being worked on. */
export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="secondary"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }}
    >
      {copied ? "Copiado!" : "Copiar detalhe"}
    </Button>
  );
}
