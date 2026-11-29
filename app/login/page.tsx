import Image from "next/image";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { getSessionUser } from "@/server/session";

export const metadata = { title: "Entrar" };

export default async function LoginPage() {
  if (await getSessionUser()) redirect("/hoje");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pt-4 pb-6">
      <Image
        src="/logo.png"
        alt="My Progress. Treine, evolua, conquiste."
        width={993}
        height={658}
        priority
        className="mx-auto h-auto w-full"
      />
      <div className="flex flex-1 flex-col justify-center gap-6">
        <h1 className="text-3xl font-bold">Entrar</h1>
        <LoginForm />
        <p className="text-muted-foreground">
          O cadastro é só por convite. Peça um link ao administrador.
        </p>
      </div>
    </main>
  );
}
