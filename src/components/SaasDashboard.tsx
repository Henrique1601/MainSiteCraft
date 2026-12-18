"use client";

import { Calendar, Film, LayoutDashboard, Share2, Users } from "lucide-react";
import type {
  DarkVideoProject,
  SiteConnectorSummary,
  WorkerJob,
} from "@/lib/schemas";
import { DarkChannelStudio } from "./DarkChannelStudio";
import { EmbeddedSiteWorkspace } from "./EmbeddedSiteWorkspace";
import { UnifiedCalendar } from "./UnifiedCalendar";

export type SaasSection = "overview" | "dark" | "crm" | "socialcraft" | "calendar";

interface SaasDashboardProps {
  section: SaasSection;
  onSelectSection: (section: SaasSection) => void;
  connectors: { crm: SiteConnectorSummary; socialcraft: SiteConnectorSummary };
  videos: DarkVideoProject[];
  jobs: WorkerJob[];
  onRefresh: () => Promise<void>;
}

function ConnectorCard({
  site,
  onOpenInside,
}: {
  site: SiteConnectorSummary;
  onOpenInside: () => void;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-zinc-100">{site.name}</h3>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                site.source === "live"
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {site.source === "live" ? "Live API" : "Modo Demo"}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-zinc-500">{site.url}</p>
        </div>
        <button
          type="button"
          onClick={onOpenInside}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-300 hover:bg-indigo-500/20"
        >
          Abrir no painel →
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {site.metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2.5"
          >
            <p className="text-xs text-zinc-400">{m.label}</p>
            <p className="mt-0.5 text-lg font-semibold text-zinc-100">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-4 space-y-2">
        {site.recentItems.map((item) => (
          <div
            key={item.title}
            className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800/80 bg-zinc-950/70 px-3 py-2 text-xs"
          >
            <div className="min-w-0">
              <p className="truncate font-medium text-zinc-200">{item.title}</p>
              <p className="truncate text-zinc-500">{item.meta}</p>
            </div>
            <span className="shrink-0 rounded bg-zinc-800 px-2 py-0.5 text-zinc-300">
              {item.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SaasDashboard({
  section,
  onSelectSection,
  connectors,
  videos,
  jobs,
  onRefresh,
}: SaasDashboardProps) {
  const navItems: { id: SaasSection; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Visão Geral", icon: LayoutDashboard },
    { id: "dark", label: "Canal Dark", icon: Film },
    { id: "crm", label: "Prospector CRM", icon: Users },
    { id: "socialcraft", label: "SocialCraft", icon: Share2 },
    { id: "calendar", label: "Calendário", icon: Calendar },
  ];

  const pendingJobs = jobs.filter((j) => j.status === "pending").length;

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <aside className="flex flex-row gap-2 overflow-x-auto lg:flex-col">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-indigo-600 text-white"
                  : "border border-zinc-800 bg-zinc-900/50 text-zinc-300 hover:bg-zinc-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </aside>

      <div className="space-y-6">
        {section === "overview" && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Users className="h-4 w-4 text-cyan-400" />
                  Prospector CRM
                </div>
                <p className="mt-2 text-2xl font-semibold text-zinc-100">
                  {connectors.crm.metrics[0]?.value ?? "0"}
                </p>
                <p className="mt-1 text-xs text-zinc-500">{connectors.crm.metrics[0]?.label}</p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Share2 className="h-4 w-4 text-violet-400" />
                  SocialCraft
                </div>
                <p className="mt-2 text-2xl font-semibold text-zinc-100">
                  {connectors.socialcraft.metrics[0]?.value ?? "0"}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {connectors.socialcraft.metrics[0]?.label}
                </p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Film className="h-4 w-4 text-amber-400" />
                  Vídeos Canal Dark
                </div>
                <p className="mt-2 text-2xl font-semibold text-zinc-100">{videos.length}</p>
                <p className="mt-1 text-xs text-zinc-500">Em pipeline ativo</p>
              </div>
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Film className="h-4 w-4 text-emerald-400" />
                  Fila Worker PC
                </div>
                <p className="mt-2 text-2xl font-semibold text-zinc-100">{pendingJobs}</p>
                <p className="mt-1 text-xs text-zinc-500">Jobs pendentes</p>
              </div>
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <ConnectorCard
                site={connectors.crm}
                onOpenInside={() => onSelectSection("crm")}
              />
              <ConnectorCard
                site={connectors.socialcraft}
                onOpenInside={() => onSelectSection("socialcraft")}
              />
            </div>
          </>
        )}

        {section === "dark" && (
          <DarkChannelStudio videos={videos} jobs={jobs} onRefresh={onRefresh} />
        )}

        {section === "crm" && (
          <EmbeddedSiteWorkspace
            site={connectors.crm}
            itemNoun="lead"
            defaultStatus="novo"
            onRefresh={onRefresh}
          />
        )}

        {section === "socialcraft" && (
          <EmbeddedSiteWorkspace
            site={connectors.socialcraft}
            itemNoun="post"
            defaultStatus="rascunho"
            onRefresh={onRefresh}
          />
        )}

        {section === "calendar" && (
          <UnifiedCalendar
            videos={videos}
            connectors={connectors}
            onOpenSection={(target) => onSelectSection(target)}
          />
        )}
      </div>
    </div>
  );
}
