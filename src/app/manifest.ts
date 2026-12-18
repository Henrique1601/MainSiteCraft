import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MainSiteCraft — Escritório & Painel Central",
    short_name: "MainSiteCraft",
    description:
      "Hub unificado para Prospector CRM, SocialCraft e Canal Dark (Flow + Music + Worker).",
    start_url: "/",
    display: "standalone",
    background_color: "#09090b",
    theme_color: "#6366f1",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
