"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import { NoticeDialog } from "@/components/ui/notice-dialog";
import { authClient } from "@/lib/auth-client";
import { failureCode, signInFailureMessage } from "@/lib/auth/passkey-messages";
import { hasPasskeyHere, rememberPasskeyHere } from "@/lib/auth/passkey-device";
import {
  isUnknownPasskey,
  signalUnknownPasskey,
  type PasskeySignIn,
} from "@/lib/auth/passkey-signal";
import { reportClientErrorAction } from "@/server/error-actions";
import { loginSchema } from "@/lib/schemas/auth";
import { usePasskeySupport } from "@/lib/use-passkey-support";
import { useHydrated } from "@/lib/use-hydrated";

/** E-mail and password first; below it, "Entrar com digital" (the phone's fingerprint), as in Android apps. */
export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [notActivated, setNotActivated] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const hydrated = useHydrated();
  const passkeys = usePasskeySupport();

  function enter() {
    router.replace("/hoje");
    router.refresh();
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: form.get("email"),
      password: form.get("password"),
    });
    if (!parsed.success) {
      setError("Informe e-mail e senha.");
      return;
    }
    setPending(true);
    setError(null);
    const { error: authError } = await authClient.signIn.email(parsed.data);
    if (authError) {
      // One message for every failure: wrong password, unknown e-mail, blocked, rate limit.
      setError(
        authError.status === 429
          ? "Muitas tentativas. Aguarde um minuto."
          : "E-mail ou senha incorretos, ou conta bloqueada.",
      );
      setPending(false);
      return;
    }
    enter();
  }

  async function signInWithFingerprint(retries = 3) {
    setPending(true);
    setError(null);
    setDetail(null);
    const { error: passkeyError, webauthn } = (await authClient.signIn.passkey({
      returnWebAuthnResponse: true,
    })) as PasskeySignIn;
    if (passkeyError && isUnknownPasskey(passkeyError) && webauthn?.response.id && retries > 0) {
      // The phone offered an old passkey that no longer exists: tell it to delete that one and
      // ask again, so the person only has to confirm the fingerprint once more.
      if (await signalUnknownPasskey(webauthn.response.id)) {
        return signInWithFingerprint(retries - 1);
      }
    }
    if (passkeyError) {
      const code = failureCode(passkeyError);
      setError(signInFailureMessage(passkeyError));
      setDetail(code || null);
      // The reason the browser gave, so the administrator can see why the fingerprint failed.
      void reportClientErrorAction({
        route: "/login (digital)",
        message: `Falha na digital: ${code || "sem código"}`,
      });
      setPending(false);
      return;
    }
    rememberPasskeyHere();
    enter();
  }

  /** Without a fingerprint activated on this phone the browser would only say "no passkey available". */
  function onFingerprint() {
    if (!hasPasskeyHere()) {
      setNotActivated(true);
      return;
    }
    void signInWithFingerprint();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div>
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <Label htmlFor="password">Senha</Label>
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
          {detail && <span className="mt-1 block text-sm opacity-80">Código: {detail}</span>}
          {detail?.startsWith("PASSKEY_NOT_FOUND") && (
            <span className="mt-1 block text-sm">
              Seu celular guarda uma digital antiga deste app. Toque em Entrar com digital de novo e
              escolha outra, ou apague as antigas no Gerenciador de senhas do Google.
            </span>
          )}
        </p>
      )}
      <Button type="submit" size="full" disabled={pending || !hydrated}>
        {pending ? "Entrando..." : "Entrar"}
      </Button>
      {passkeys && (
        <>
          <div className="flex items-center gap-3 text-muted-foreground" aria-hidden>
            <span className="h-px flex-1 bg-border" />
            <span>ou</span>
            <span className="h-px flex-1 bg-border" />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="full"
            disabled={pending || !hydrated}
            onClick={onFingerprint}
          >
            <Fingerprint aria-hidden className="size-6" />
            Entrar com digital
          </Button>
        </>
      )}
      {notActivated && (
        <NoticeDialog
          icon={<Fingerprint className="size-9" />}
          title="Ative a digital primeiro"
          primaryLabel="Entendi"
          onPrimary={() => setNotActivated(false)}
          secondaryLabel="Já ativei, tentar assim mesmo"
          onSecondary={() => {
            setNotActivated(false);
            void signInWithFingerprint();
          }}
        >
          Este celular ainda não tem a digital ativada. Entre com e-mail e senha e ative em{" "}
          <strong className="text-foreground">Perfil › Desbloqueio por digital</strong>.
        </NoticeDialog>
      )}
    </form>
  );
}
