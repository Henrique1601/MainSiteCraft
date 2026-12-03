import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MainSiteCraft — Escritório de Agentes & Painel Central",
  description:
    "Hub unificado para administrar Prospector CRM, SocialCraft e o pipeline híbrido do Canal Dark (Google Flow + Music + Worker local).",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    shortcut: "/icon.svg",
  },
  openGraph: {
    title: "MainSiteCraft — Escritório de Agentes & Painel Central",
    description:
      "Controle Prospector CRM, SocialCraft e Canal Dark em um único painel com Escritório Virtual e Dashboard SaaS.",
    type: "website",
    images: [{ url: "/og-image.svg", width: 1200, height: 630, alt: "MainSiteCraft" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "MainSiteCraft",
    description: "Escritório de Agentes & Painel Central",
    images: ["/og-image.svg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full dark antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100">{children}</body>
    </html>
  );
}
