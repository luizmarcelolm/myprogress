"use client";

import { Button } from "@/components/ui/button";

// Never show internal details (stack, SQL, table names) to the user.
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <p role="alert" className="text-xl">
        Algo deu errado. Tente de novo.
      </p>
      <Button onClick={reset}>Tentar de novo</Button>
    </main>
  );
}
