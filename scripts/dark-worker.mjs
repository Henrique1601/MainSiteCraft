/**
 * Worker para rodar no PC de casa (Node 20+, FFmpeg e Ollama locais opcionais).
 * Uso: node scripts/dark-worker.mjs
 * Variáveis:
 *   MAINSITECRAFT_URL (padrão http://localhost:3000)
 *   WORKER_SECRET
 *   OLLAMA_URL (padrão http://127.0.0.1:11434)
 *   OLLAMA_MODEL (opcional; detecta automaticamente o primeiro modelo instalado)
 */
import { execFile } from "node:child_process";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const BASE_URL = (process.env.MAINSITECRAFT_URL || "http://localhost:3000").replace(/\/$/, "");
const SECRET = process.env.WORKER_SECRET || "";
const OLLAMA_URL = (process.env.OLLAMA_URL || "http://127.0.0.1:11434").replace(/\/$/, "");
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

async function uploadFinalOutput(videoId, filePath) {
  const bytes = await fs.readFile(filePath);
  const fd = new FormData();
  fd.append("file", new Blob([bytes], { type: "video/mp4" }), path.basename(filePath));
  fd.append("videoId", videoId);
  fd.append("kind", "output");

  const res = await fetch(`${BASE_URL}/api/dark/upload`, {
    method: "POST",
    headers: SECRET ? { "x-worker-secret": SECRET } : undefined,
    body: fd,
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.assetUrl || null;
}

async function hasFfmpeg() {
  try {
    await execFileAsync("ffmpeg", ["-version"]);
    return true;
  } catch {
    return false;
  }
}

async function resolveOllamaModel() {
  if (process.env.OLLAMA_MODEL) return process.env.OLLAMA_MODEL;
  const res = await fetch(`${OLLAMA_URL}/api/tags`);
  if (!res.ok) throw new Error("Ollama offline");
  const data = await res.json();
  const first = data?.models?.[0]?.name;
  if (!first) throw new Error("Nenhum modelo instalado no Ollama");
  return first;
}

async function runOllamaScriptJob(job) {
  const assets = job.videoAssets || {};
  const model = await resolveOllamaModel();
  const aspect = assets.platform === "youtube_long" ? "16:9 widescreen" : "9:16 vertical";
  const prompt = [
    `Você é um roteirista de Canal Dark viral.`,
    `Título: "${job.videoTitle}" | Nicho: "${assets.niche || "Geral"}" | Formato: ${aspect}.`,
    `Responda APENAS JSON válido com:`,
    `{"hook":"frase forte em pt-BR","script":"roteiro curto em 3 blocos","musicPrompt":"prompt em inglês para música instrumental","scenes":["prompt visual cena 1 em inglês para Google Flow ${aspect}","prompt cena 2","prompt cena 3"]}`,
  ].join("\n");

  const res = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, prompt, stream: false, format: "json" }),
  });
  if (!res.ok) throw new Error(`Erro Ollama: ${res.status}`);
  const raw = await res.json();
  const parsed = JSON.parse(raw.response);

  const scenes = assets.scenes || [];
  await fetch(`${BASE_URL}/api/dark/videos`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({
      id: job.videoId,
      hook: parsed.hook,
      script: parsed.script,
      musicPrompt: parsed.musicPrompt,
    }),
  });

  if (Array.isArray(parsed.scenes)) {
    for (let i = 0; i < Math.min(scenes.length, parsed.scenes.length); i += 1) {
      await fetch(`${BASE_URL}/api/dark/videos`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          id: job.videoId,
          sceneId: scenes[i].id,
          visualPromptForFlow: String(parsed.scenes[i]),
        }),
      });
    }
  }

  return { mode: "ollama", model };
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

  const srtPath = path.join(jobDir, "subs.srt");
  const hookText = (assets?.hook || job.videoTitle || "").replace(/\r?\n/g, " ").trim();
  await fs.writeFile(srtPath, `1\n00:00:00,200 --> 00:00:04,500\n${hookText}\n`, "utf-8");

  const finalOut = path.join(jobDir, `${job.videoId}_final.mp4`);
  if (assets?.musicAssetUrl) {
    const musicPath = path.join(jobDir, "music.mp3");
    await downloadAsset(assets.musicAssetUrl, musicPath);
    try {
      await execFileAsync("ffmpeg", [
        "-y",
        "-i",
        mergedVideo,
        "-i",
        musicPath,
        "-vf",
        `subtitles='${srtPath.replace(/\\/g, "/").replace(/:/g, "\\:")}'`,
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-shortest",
        "-c:a",
        "aac",
        finalOut,
      ]);
    } catch {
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
    }
  } else {
    await fs.copyFile(mergedVideo, finalOut);
  }

  const uploadedUrl = await uploadFinalOutput(job.videoId, finalOut).catch(() => null);
  return { mode: "ffmpeg", outputPath: uploadedUrl || finalOut };
}

async function pollOnce() {
  try {
    const res = await fetch(`${BASE_URL}/api/dark/jobs?status=pending`, { headers });
    if (!res.ok) return;
    const { jobs } = await res.json();
    if (!Array.isArray(jobs) || jobs.length === 0) return;

    const job = jobs[0];
    console.log(`[worker] Assumindo job ${job.id} (${job.taskType} · ${job.videoTitle})`);

    await fetch(`${BASE_URL}/api/dark/jobs`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        jobId: job.id,
        action: "claim",
        workerHost: HOST,
        log: `Executando ${job.taskType} em ${HOST}...`,
      }),
    });

    if (job.taskType === "generate_ai_script") {
      const ai = await runOllamaScriptJob(job);
      await fetch(`${BASE_URL}/api/dark/jobs`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          jobId: job.id,
          action: "complete",
          workerHost: HOST,
          log: `Roteiro + Prompts gerados via Ollama (${ai.model}) em ${HOST}`,
        }),
      });
      console.log(`[worker] Job Ollama ${job.id} concluído (${ai.model}).`);
      return;
    }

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
