"use client";

import { useState } from "react";
import { Bot, Box, Cpu, Film, LayoutGrid, MonitorCheck, Share2, Users } from "lucide-react";
import type { AgentStation, WorkerJob } from "@/lib/schemas";

interface VirtualOfficeProps {
  agents: AgentStation[];
  jobs: WorkerJob[];
  onOpenModule: (module: "overview" | "dark" | "crm" | "socialcraft") => void;
}

const STATUS_STYLES: Record<
  AgentStation["status"],
  { label: string; dot: string; badge: string; glow: string }
> = {
  working: {
    label: "Em execução",
    dot: "bg-emerald-400 animate-pulse",
    badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    glow: "shadow-[0_0_25px_rgba(16,185,129,0.22)] border-emerald-500/50",
  },
  waiting_input: {
    label: "Aguardando você",
    dot: "bg-amber-400 animate-pulse",
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    glow: "shadow-[0_0_25px_rgba(245,158,11,0.2)] border-amber-500/50",
  },
  idle: {
    label: "Em espera",
    dot: "bg-sky-400",
    badge: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    glow: "border-zinc-800 hover:border-indigo-500/60",
  },
  offline: {
    label: "Offline",
    dot: "bg-zinc-500",
    badge: "border-zinc-700 bg-zinc-800 text-zinc-400",
    glow: "border-zinc-800 opacity-75",
  },
};

function StationIcon({ system }: { system: AgentStation["system"] }) {
  if (system === "crm") return <Users className="h-5 w-5 text-cyan-400" />;
  if (system === "socialcraft") return <Share2 className="h-5 w-5 text-violet-400" />;
  if (system === "dark_channel") return <Film className="h-5 w-5 text-amber-400" />;
  return <Cpu className="h-5 w-5 text-emerald-400" />;
}

export function VirtualOffice({ agents, jobs, onOpenModule }: VirtualOfficeProps) {
  const [layout, setLayout] = useState<"3d" | "cards">("3d");

  const targetForSystem = (
    system: AgentStation["system"]
  ): "dark" | "crm" | "socialcraft" => {
    if (system === "crm") return "crm";
    if (system === "socialcraft") return "socialcraft";
    return "dark";
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-indigo-400">
              <Bot className="h-4 w-4" />
              Escritório Virtual de Agentes
            </div>
            <h2 className="mt-1 text-xl font-semibold text-zinc-100">
              Operação ao vivo do ecossistema
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
              <button
                type="button"
                onClick={() => setLayout("3d")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  layout === "3d"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                3D Sala
              </button>
              <button
                type="button"
                onClick={() => setLayout("cards")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  layout === "cards"
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
            </div>
            <span className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-xs text-zinc-400">
              {agents.length} estações
            </span>
          </div>
        </div>

        {layout === "3d" ? (
          <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.14),_transparent_55%)] bg-zinc-950 p-6 sm:p-8">
            <div
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "linear-gradient(to right, #27272a 1px, transparent 1px), linear-gradient(to bottom, #27272a 1px, transparent 1px)",
                backgroundSize: "32px 32px",
              }}
            />

            <div className="relative grid gap-6 md:grid-cols-2" style={{ perspective: "1200px" }}>
              {agents.map((agent) => {
                const style = STATUS_STYLES[agent.status];
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => onOpenModule(targetForSystem(agent.system))}
                    className={`group relative flex flex-col justify-between rounded-2xl border bg-zinc-900/90 p-5 text-left transition duration-300 hover:-translate-y-1 ${style.glow}`}
                    style={{
                      transformStyle: "preserve-3d",
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="relative flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-950 shadow-inner">
                          <StationIcon system={agent.system} />
                          <span
                            className={`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-zinc-950 ${style.dot}`}
                          />
                        </div>
                        <div>
                          <h3 className="font-semibold text-zinc-100 group-hover:text-indigo-300">
                            {agent.name}
                          </h3>
                          <p className="text-xs text-zinc-400">{agent.role}</p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${style.badge}`}
                      >
                        {style.label}
                      </span>
                    </div>

                    <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/90 px-3.5 py-2.5">
                      <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                        Monitor da mesa
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-sm text-zinc-200">
                        {agent.currentTask}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-4">
                      <div className="flex-1">
                        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-indigo-500 transition-all"
                            style={{ width: `${agent.progress}%` }}
                          />
                        </div>
                      </div>
                      <span className="text-xs font-medium text-indigo-400 group-hover:translate-x-0.5 transition">
                        Entrar →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {agents.map((agent) => {
              const style = STATUS_STYLES[agent.status];
              return (
                <div
                  key={agent.id}
                  className="group relative flex flex-col justify-between rounded-xl border border-zinc-800 bg-zinc-950/90 p-5 transition hover:border-indigo-500/50"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900">
                          <StationIcon system={agent.system} />
                        </div>
                        <div>
                          <h3 className="font-medium text-zinc-100">{agent.name}</h3>
                          <p className="text-xs text-zinc-400">{agent.role}</p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
                        {style.label}
                      </span>
                    </div>

                    <p className="mt-4 rounded-lg border border-zinc-800/80 bg-zinc-900/60 px-3 py-2 text-sm text-zinc-300">
                      {agent.currentTask}
                    </p>
                  </div>

                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>Carga da estação</span>
                      <span>{agent.progress}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${agent.progress}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs text-zinc-500">Ping: {agent.lastPing}</span>
                      <button
                        type="button"
                        onClick={() => onOpenModule(targetForSystem(agent.system))}
                        className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                      >
                        Abrir estação →
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-medium text-zinc-200">
          <MonitorCheck className="h-4 w-4 text-emerald-400" />
          Log recente do Worker (PC de Casa)
        </div>
        {jobs.length === 0 ? (
          <p className="text-sm text-zinc-500">Nenhum job registrado ainda.</p>
        ) : (
          <div className="space-y-2">
            {jobs.slice(0, 4).map((job) => (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-zinc-400">{job.id}</span>
                  <span className="font-medium text-zinc-200">{job.videoTitle}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-zinc-400">{job.log}</span>
                  <span className="rounded bg-zinc-800 px-2 py-0.5 font-mono text-zinc-300">
                    {job.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
