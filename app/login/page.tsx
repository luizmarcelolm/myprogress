import Image from "next/image";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getSessionUser } from "@/server/session";

export const metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/hoje");
  return (
    <main className="mx-auto flex h-dvh max-w-md flex-col overflow-hidden px-6 pt-2 pb-4">
      <Image
        src="/logo.png"
        alt="My Progress. Treine, evolua, conquiste."
        width={993}
        height={658}
        priority
        className="mx-auto h-auto max-h-[30dvh] w-auto max-w-full object-contain"
      />
      <div className="flex min-h-0 flex-1 flex-col justify-center gap-4">
        <h1 className="text-2xl font-bold">Entrar</h1>
        <LoginForm />
        <p className="text-sm leading-snug text-muted-foreground">
          O cadastro é só por convite. Peça um link ao administrador.
        </p>
      </div>
    </main>
  );
}
