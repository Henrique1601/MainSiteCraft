"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, Database, LayoutDashboard, Lock, RefreshCw } from "lucide-react";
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
  storageMode: "postgres" | "local";
  pinEnabled: boolean;
}

export function MainHub() {
  const [view, setView] = useState<"office" | "dashboard">("office");
  const [saasSection, setSaasSection] = useState<SaasSection>("overview");
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [pinRequired, setPinRequired] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/overview", { cache: "no-store" });
      if (res.status === 401) {
        setPinRequired(true);
        setData(null);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as OverviewResponse;
        setPinRequired(false);
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/overview", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          if (active) setPinRequired(true);
          return null;
        }
        return res.ok ? ((await res.json()) as OverviewResponse) : null;
      })
      .then((json) => {
        if (active && json) {
          setPinRequired(false);
          setData(json);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const hasActiveJobs = Boolean(
    data?.workerJobs.some((j) => j.status === "pending" || j.status === "claimed")
  );

  useEffect(() => {
    if (pinRequired || !data) return;
    const intervalMs = hasActiveJobs ? 8000 : 30000;
    const id = setInterval(() => {
      void loadOverview();
    }, intervalMs);
    return () => clearInterval(id);
  }, [pinRequired, data, hasActiveJobs, loadOverview]);

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPinError("");
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: pinInput, action: "login" }),
    });
    if (!res.ok) {
      setPinError("PIN inválido");
      return;
    }
    setPinInput("");
    await loadOverview();
  }

  async function handleLock() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setPinRequired(true);
    setData(null);
  }

  function openModuleFromOffice(section: SaasSection) {
    setSaasSection(section);
    setView("dashboard");
  }

  if (pinRequired) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-zinc-100">
        <form
          onSubmit={handlePinSubmit}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold">MainSiteCraft Protegido</h1>
              <p className="text-xs text-zinc-400">Digite seu PIN de acesso</p>
            </div>
          </div>

          <input
            type="password"
            placeholder="PIN..."
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
            autoFocus
            required
          />
          {pinError && <p className="text-xs text-rose-400">{pinError}</p>}

          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Entrar no painel
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="MainSiteCraft" className="h-9 w-9 rounded-lg" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-zinc-100">
                  MainSiteCraft
                </h1>
                {data && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[10px] text-zinc-400">
                    <Database className="h-2.5 w-2.5" />
                    {data.storageMode === "postgres" ? "Postgres" : "Local"}
                  </span>
                )}
              </div>
              <p className="text-xs text-zinc-400">
                CRM · SocialCraft · Canal Dark (Flow + Music + Worker)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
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
              {hasActiveJobs ? "Ao vivo (8s)" : "Atualizar"}
            </button>

            {data?.pinEnabled && (
              <button
                type="button"
                onClick={() => void handleLock()}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-xs text-zinc-400 hover:text-zinc-200"
                title="Bloquear painel"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
            )}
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
