"use client";

import { Bot, Cpu, Film, MonitorCheck, Share2, Users } from "lucide-react";
import type { AgentStation, WorkerJob } from "@/lib/schemas";

interface VirtualOfficeProps {
  agents: AgentStation[];
  jobs: WorkerJob[];
  onOpenModule: (module: "overview" | "dark" | "crm" | "socialcraft") => void;
}

const STATUS_STYLES: Record<
  AgentStation["status"],
  { label: string; dot: string; badge: string }
> = {
  working: {
    label: "Em execução",
    dot: "bg-emerald-400 animate-pulse",
    badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  waiting_input: {
    label: "Aguardando você",
    dot: "bg-amber-400 animate-pulse",
    badge: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  idle: {
    label: "Em espera",
    dot: "bg-sky-400",
    badge: "border-sky-500/30 bg-sky-500/10 text-sky-300",
  },
  offline: {
    label: "Offline",
    dot: "bg-zinc-500",
    badge: "border-zinc-700 bg-zinc-800 text-zinc-400",
  },
};

function StationIcon({ system }: { system: AgentStation["system"] }) {
  if (system === "crm") return <Users className="h-5 w-5 text-cyan-400" />;
  if (system === "socialcraft") return <Share2 className="h-5 w-5 text-violet-400" />;
  if (system === "dark_channel") return <Film className="h-5 w-5 text-amber-400" />;
  return <Cpu className="h-5 w-5 text-emerald-400" />;
}

export function VirtualOffice({ agents, jobs, onOpenModule }: VirtualOfficeProps) {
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
          <span className="rounded-full border border-zinc-700 bg-zinc-950 px-3 py-1 text-xs text-zinc-400">
            {agents.length} estações conectadas
          </span>
        </div>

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
