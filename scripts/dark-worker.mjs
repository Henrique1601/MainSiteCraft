/**
 * Worker leve para rodar no PC de casa (Node 20+).
 * Uso: node scripts/dark-worker.mjs
 * Variáveis opcionais: MAINSITECRAFT_URL (padrão http://localhost:3000), WORKER_SECRET
 */
import os from "node:os";

const BASE_URL = (process.env.MAINSITECRAFT_URL || "http://localhost:3000").replace(/\/$/, "");
const SECRET = process.env.WORKER_SECRET || "";
const HOST = os.hostname();

const headers = {
  "Content-Type": "application/json",
  ...(SECRET ? { "x-worker-secret": SECRET } : {}),
};

async function pollOnce() {
  try {
    const res = await fetch(`${BASE_URL}/api/dark/jobs?status=pending`, { headers });
    if (!res.ok) return;
    const { jobs } = await res.json();
    if (!Array.isArray(jobs) || jobs.length === 0) return;

    const job = jobs[0];
    console.log(`[worker] Assumindo job ${job.id} (${job.videoTitle})`);

    await fetch(`${BASE_URL}/api/dark/jobs`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jobId: job.id,
        action: "claim",
        workerHost: HOST,
        log: `Processando localmente em ${HOST}...`,
      }),
    });

    // Aqui você pode acoplar FFmpeg / Remotion / CLI local no seu PC
    await new Promise((r) => setTimeout(r, 2000));

    await fetch(`${BASE_URL}/api/dark/jobs`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jobId: job.id,
        action: "complete",
        workerHost: HOST,
        log: `Render finalizado em ${HOST}`,
        outputVideoUrl: `local://${HOST}/renders/${job.videoId}.mp4`,
      }),
    });

    console.log(`[worker] Job ${job.id} concluído.`);
  } catch (err) {
    console.error("[worker] Erro ao consultar fila:", err.message);
  }
}

console.log(`[worker] Conectado em ${BASE_URL} como ${HOST}. Aguardando jobs...`);
setInterval(pollOnce, 5000);
pollOnce();
