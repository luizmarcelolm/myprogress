"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { reportClientErrorAction } from "@/server/error-actions";

/**
 * What the person sees when something breaks: a short sentence, never details (stack, SQL, table
 * names). Errors raised in the browser are reported to the error log; errors raised on the server
 * carry a `digest` and were already logged there (instrumentation.ts).
 */
export function ErrorScreen({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (error.digest) return;
    void reportClientErrorAction({
      route: window.location.pathname,
      message: error.message,
      stack: error.stack,
    });
  }, [error]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
      <p role="alert" className="text-xl">
        Algo deu errado. Tente de novo.
      </p>
      <Button onClick={reset}>Tentar de novo</Button>
    </main>
  );
}
