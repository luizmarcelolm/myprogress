"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { forgetPasskeyHere, rememberPasskeyHere } from "@/lib/auth/passkey-device";
import { signalUnknownPasskey } from "@/lib/auth/passkey-signal";
import { registerFailureMessage } from "@/lib/auth/passkey-messages";
import { formatDate } from "@/lib/format";
import { useHydrated } from "@/lib/use-hydrated";
import { usePasskeySupport } from "@/lib/use-passkey-support";
import type { PasskeyRow } from "@/server/passkeys";

type Message = { text: string; error: boolean };

/** Perfil > Digital: turn the fingerprint sign-in on for this phone, see the phones, remove one. */
export function PasskeyManager({ keys }: { keys: PasskeyRow[] }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const supported = usePasskeySupport();
  const [message, setMessage] = useState<Message | null>(null);
  const [removing, setRemoving] = useState<string | null>(null); // the key waiting for confirmation
  const [pending, startTransition] = useTransition();

  function enable() {
    setMessage(null);
    startTransition(async () => {
      // The label the phone shows when it asks which account to use: only the app name, nothing personal.
      const { error } = await authClient.passkey.addPasskey({
        name: "My Progress",
        authenticatorAttachment: "platform",
      });
      if (error) {
        // This phone already has a key for the account: it is activated here too.
        if ("code" in error && error.code === "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED") {
          rememberPasskeyHere();
        }
        return setMessage({ text: registerFailureMessage(error), error: true });
      }
      rememberPasskeyHere();
      setMessage({
        text: "Digital ativada. Na próxima vez, toque em Entrar com digital.",
        error: false,
      });
      router.refresh();
    });
  }

  function remove(id: string, credentialId: string) {
    setMessage(null);
    startTransition(async () => {
      const { error } = await authClient.passkey.deletePasskey({ id });
      setRemoving(null);
      if (error) return setMessage({ text: "Não deu para remover. Tente de novo.", error: true });
      // Also ask the phone to forget it, or it would keep offering a digital the app no longer knows.
      await signalUnknownPasskey(credentialId);
      if (keys.length <= 1) forgetPasskeyHere(); // no key left: nothing to unlock with on this phone
      setMessage({ text: "Digital removida.", error: false });
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {keys.length === 0 ? (
        <Card data-testid="passkey-empty">
          <p>Nenhuma digital cadastrada.</p>
        </Card>
      ) : (
        <ul className="space-y-2" data-testid="passkey-list" aria-label="Digitais cadastradas">
          {keys.map((key) => (
            <li key={key.id} className="space-y-3 rounded-2xl border bg-card p-4">
              <div className="flex items-center gap-3">
                <Fingerprint aria-hidden className="size-6 shrink-0 text-primary" />
                <p className="font-semibold">
                  Digital cadastrada{key.createdAt ? ` em ${formatDate(key.createdAt)}` : ""}
                </p>
              </div>
              {removing === key.id ? (
                <div className="space-y-3">
                  <p>Remover esta digital? Você pode cadastrar de novo quando quiser.</p>
                  <div className="grid grid-cols-2 gap-3">
                    <Button
                      variant="destructive"
                      disabled={!hydrated || pending}
                      onClick={() => remove(key.id, key.credentialId)}
                    >
                      Remover
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={pending}
                      onClick={() => setRemoving(null)}
                    >
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <Button
                  size="full"
                  variant="secondary"
                  disabled={!hydrated || pending}
                  onClick={() => setRemoving(key.id)}
                >
                  Remover
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={message.error ? "text-destructive" : "text-primary"}
        >
          {message.text}
        </p>
      )}

      {hydrated && !supported ? (
        <p className="text-muted-foreground">
          Este navegador não aceita digital. Abra o app no Chrome do celular.
        </p>
      ) : (
        <Button size="full" disabled={!hydrated || !supported || pending} onClick={enable}>
          <Fingerprint aria-hidden className="size-6" />
          {keys.length === 0 ? "Ativar digital neste celular" : "Cadastrar outro celular"}
        </Button>
      )}
    </div>
  );
}
