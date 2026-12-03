"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, LayoutDashboard, RefreshCw } from "lucide-react";
import type {
  AgentStation,
  DarkVideoProject,
  SiteConnectorSummary,
  WorkerJob,
} from "@/lib/schemas";
import { SaasDashboard, type SaasSection } from "./SaasDashboard";
import { VirtualOffice } from "./VirtualOffice";

interface OverviewResponse {
  agents: AgentStation[];
  connectors: { crm: SiteConnectorSummary; socialcraft: SiteConnectorSummary };
  darkVideos: DarkVideoProject[];
  workerJobs: WorkerJob[];
}

export function MainHub() {
  const [view, setView] = useState<"office" | "dashboard">("office");
  const [saasSection, setSaasSection] = useState<SaasSection>("overview");
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/overview", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as OverviewResponse;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/overview", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<OverviewResponse>) : null))
      .then((json) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openModuleFromOffice(section: SaasSection) {
    setSaasSection(section);
    setView("dashboard");
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="MainSiteCraft" className="h-9 w-9 rounded-lg" />
            <div>
              <h1 className="text-base font-bold tracking-tight text-zinc-100">
                MainSiteCraft
              </h1>
              <p className="text-xs text-zinc-400">
                CRM · SocialCraft · Canal Dark (Flow + Music + Worker)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
              <button
                type="button"
                onClick={() => setView("office")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  view === "office"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Building2 className="h-3.5 w-3.5" />
                Escritório
              </button>
              <button
                type="button"
                onClick={() => setView("dashboard")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  view === "dashboard"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard SaaS
              </button>
            </div>

            <button
              type="button"
              onClick={() => void loadOverview()}
              disabled={loading}
              aria-label="Atualizar painel"
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-300 hover:border-zinc-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Atualizar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {!data ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-10 text-center text-sm text-zinc-400">
            Carregando estações e conectores do MainSiteCraft...
          </div>
        ) : view === "office" ? (
          <VirtualOffice
            agents={data.agents}
            jobs={data.workerJobs}
            onOpenModule={openModuleFromOffice}
          />
        ) : (
          <SaasDashboard
            section={saasSection}
            onSelectSection={setSaasSection}
            connectors={data.connectors}
            videos={data.darkVideos}
            jobs={data.workerJobs}
            onRefresh={loadOverview}
          />
        )}
      </main>
    </div>
  );
}
