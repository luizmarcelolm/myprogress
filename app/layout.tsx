import type { Metadata, Viewport } from "next";
import { ServiceWorker } from "@/components/system/service-worker";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Meu Progresso", template: "%s · Meu Progresso" },
  description: "Treino e dieta, dia a dia.",
  applicationName: "Meu Progresso",
  appleWebApp: { capable: true, title: "Progresso", statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#171717",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <body>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
