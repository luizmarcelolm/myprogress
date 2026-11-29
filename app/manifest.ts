import type { MetadataRoute } from "next";

/** Makes the app installable on Android: opens full screen from the home screen icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Meu Progresso",
    short_name: "Progresso",
    description: "Treino e dieta, dia a dia.",
    lang: "pt-BR",
    start_url: "/hoje",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#171717",
    theme_color: "#171717",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
