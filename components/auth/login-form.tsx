"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { loginSchema } from "@/lib/schemas/auth";
import { useHydrated } from "@/lib/use-hydrated";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const hydrated = useHydrated();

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
    router.replace("/hoje");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div>
        <Label htmlFor="email">E-mail</Label>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </div>
      <div>
        <Label htmlFor="password">Senha</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="full" disabled={pending || !hydrated}>
        {pending ? "Entrando..." : "Entrar"}
      </Button>
    </form>
  );
}
