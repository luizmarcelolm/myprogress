"use client";

// Last resort: an error in the root layout itself. No styles or components can be trusted here.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body
        style={{ background: "#171717", color: "#fafafa", fontFamily: "sans-serif", padding: 24 }}
      >
        <p role="alert" style={{ fontSize: 20 }}>
          Algo deu errado. Tente de novo.
        </p>
        <button onClick={reset} style={{ minHeight: 48, padding: "0 20px", fontSize: 18 }}>
          Tentar de novo
        </button>
      </body>
    </html>
  );
}
