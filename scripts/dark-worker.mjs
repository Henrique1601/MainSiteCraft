/**
 * Worker para rodar no PC de casa (Node 20+ e FFmpeg opcional no PATH).
 * Uso: node scripts/dark-worker.mjs
 * Variáveis opcionais: MAINSITECRAFT_URL (padrão http://localhost:3000), WORKER_SECRET
 */
import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const BASE_URL = (process.env.MAINSITECRAFT_URL || "http://localhost:3000").replace(/\/$/, "");
const SECRET = process.env.WORKER_SECRET || "";
const HOST = os.hostname();
const WORK_ROOT = path.join(process.cwd(), "data", "worker-renders");

const headers = {
  "Content-Type": "application/json",
  ...(SECRET ? { "x-worker-secret": SECRET } : {}),
};

async function downloadAsset(urlPath, outFile) {
  const fullUrl = urlPath.startsWith("http") ? urlPath : `${BASE_URL}${urlPath}`;
  const res = await fetch(fullUrl, {
    headers: SECRET ? { "x-worker-secret": SECRET } : undefined,
  });
  if (!res.ok) throw new Error(`Falha ao baixar ${fullUrl}: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(outFile, buf);
}

async function hasFfmpeg() {
  try {
    await execFileAsync("ffmpeg", ["-version"]);
    return true;
  } catch {
    return false;
  }
}

async function renderJobWithFfmpeg(job) {
  const assets = job.videoAssets;
  const clipUrls = (assets?.scenes || []).map((s) => s.assetUrl).filter(Boolean);
  if (clipUrls.length === 0) {
    return { mode: "metadata-only", note: "Sem clipes enviados; marcado como pronto." };
  }

  const ffmpegAvailable = await hasFfmpeg();
  if (!ffmpegAvailable) {
    return {
      mode: "no-ffmpeg",
      note: "FFmpeg não encontrado no PATH; instale FFmpeg para renderizar automático.",
    };
  }

  const jobDir = path.join(WORK_ROOT, job.id);
  await fs.mkdir(jobDir, { recursive: true });

  const localClips = [];
  for (let i = 0; i < clipUrls.length; i += 1) {
    const clipPath = path.join(jobDir, `clip_${i}.mp4`);
    await downloadAsset(clipUrls[i], clipPath);
    localClips.push(clipPath);
  }

  const concatListPath = path.join(jobDir, "concat.txt");
  await fs.writeFile(
    concatListPath,
    localClips.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"),
    "utf-8"
  );

  const mergedVideo = path.join(jobDir, "merged.mp4");
  await execFileAsync("ffmpeg", [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatListPath,
    "-c",
    "copy",
    mergedVideo,
  ]);

  const finalOut = path.join(jobDir, `${job.videoId}_final.mp4`);
  if (assets?.musicAssetUrl) {
    const musicPath = path.join(jobDir, "music.mp3");
    await downloadAsset(assets.musicAssetUrl, musicPath);
    await execFileAsync("ffmpeg", [
      "-y",
      "-i",
      mergedVideo,
      "-i",
      musicPath,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-shortest",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      finalOut,
    ]);
  } else {
    await fs.copyFile(mergedVideo, finalOut);
  }

  return { mode: "ffmpeg", outputPath: finalOut };
}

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

    const result = await renderJobWithFfmpeg(job);

    await fetch(`${BASE_URL}/api/dark/jobs`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jobId: job.id,
        action: "complete",
        workerHost: HOST,
        log:
          result.mode === "ffmpeg"
            ? `Render FFmpeg concluído em ${HOST}`
            : `${result.note} (${HOST})`,
        outputVideoUrl:
          result.outputPath || `local://${HOST}/renders/${job.videoId}.mp4`,
      }),
    });

    console.log(`[worker] Job ${job.id} concluído (${result.mode}).`);
  } catch (err) {
    console.error("[worker] Erro ao consultar fila:", err.message);
  }
}

console.log(`[worker] Conectado em ${BASE_URL} como ${HOST}. Aguardando jobs...`);
setInterval(pollOnce, 5000);
pollOnce();
