import { NextResponse } from "next/server";
import { getCrmSummary, getSocialCraftSummary } from "@/lib/connectors";
import type { AgentStation } from "@/lib/schemas";
import { readStore } from "@/lib/store";

export async function GET() {
  const [store, crm, socialcraft] = await Promise.all([
    readStore(),
    getCrmSummary(),
    getSocialCraftSummary(),
  ]);

  const pendingJobs = store.jobs.filter((j) => j.status === "pending");
  const activeJob = store.jobs.find((j) => j.status === "claimed");
  const activeVideo = store.videos.find((v) => v.status !== "published");

  const agents: AgentStation[] = [
    {
      id: "agent-crm",
      name: "Agente Prospector",
      role: "Prospecção B2B & Follow-ups",
      system: "crm",
      status: crm.source === "live" ? "working" : "idle",
      currentTask:
        crm.recentItems[0]?.title
          ? `Acompanhando ${crm.recentItems[0].title}`
          : "Monitorando funil de leads",
      progress: crm.source === "live" ? 80 : 45,
      lastPing: "agora",
    },
    {
      id: "agent-social",
      name: "Agente SocialCraft",
      role: "Instagram & LinkedIn",
      system: "socialcraft",
      status: socialcraft.source === "live" ? "working" : "idle",
      currentTask:
        socialcraft.recentItems[0]?.title ?? "Aguardando próxima pauta social",
      progress: socialcraft.source === "live" ? 75 : 50,
      lastPing: "agora",
    },
    {
      id: "agent-dark",
      name: "Agente Canal Dark",
      role: "Roteiro · Google Flow · Music",
      system: "dark_channel",
      status: activeVideo ? "waiting_input" : "idle",
      currentTask: activeVideo
        ? `${activeVideo.title} (${activeVideo.status})`
        : "Pronto para gerar novo roteiro e prompts",
      progress: activeVideo ? 65 : 0,
      lastPing: "agora",
    },
    {
      id: "agent-worker",
      name: "Worker PC de Casa",
      role: "Montagem FFmpeg & Publicação",
      system: "worker",
      status: activeJob
        ? "working"
        : pendingJobs.length > 0
          ? "waiting_input"
          : "idle",
      currentTask: activeJob
        ? `Processando: ${activeJob.videoTitle}`
        : pendingJobs.length > 0
          ? `${pendingJobs.length} job(s) na fila aguardando PC`
          : "Sem jobs pendentes na fila",
      progress: activeJob ? 60 : pendingJobs.length > 0 ? 25 : 100,
      lastPing: activeJob ? "ativo" : "standby",
    },
  ];

  return NextResponse.json({
    agents,
    connectors: { crm, socialcraft },
    darkVideos: store.videos,
    workerJobs: store.jobs,
  });
}
