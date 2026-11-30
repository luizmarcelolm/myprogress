import type { Metadata, Viewport } from "next";
import { ServiceWorker } from "@/components/system/service-worker";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "My Progress", template: "%s · My Progress" },
  description: "Treino e dieta, dia a dia.",
  applicationName: "My Progress",
  appleWebApp: { capable: true, title: "My Progress", statusBarStyle: "black-translucent" },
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
