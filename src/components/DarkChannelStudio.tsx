"use client";

import { useState } from "react";
import { Check, Copy, Cpu, Film, Music, Plus, Send, Upload } from "lucide-react";
import type { DarkPlatform, DarkVideoProject, WorkerJob } from "@/lib/schemas";

interface DarkChannelStudioProps {
  videos: DarkVideoProject[];
  jobs: WorkerJob[];
  onRefresh: () => Promise<void>;
}

const STATUS_LABELS: Record<DarkVideoProject["status"], string> = {
  idea: "Ideia",
  script: "Roteiro",
  prompts_ready: "Prompts Prontos (Flow + Music)",
  assets_uploaded: "Clipes Enviados",
  worker_queued: "Na Fila do Worker",
  rendering: "Renderizando no PC",
  published: "Pronto / Publicado",
};

export function DarkChannelStudio({ videos, jobs, onRefresh }: DarkChannelStudioProps) {
  const [title, setTitle] = useState("");
  const [niche, setNiche] = useState("Curiosidades & Mistérios");
  const [platform, setPlatform] = useState<DarkPlatform>("youtube_shorts");
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function copyText(id: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    try {
      await fetch("/api/dark/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), niche: niche.trim(), platform }),
      });
      setTitle("");
      await onRefresh();
    } finally {
      setCreating(false);
    }
  }

  async function uploadAsset(
    videoId: string,
    kind: "scene" | "music",
    file: File,
    sceneId?: string
  ) {
    const key = sceneId ?? `music-${videoId}`;
    setBusyKey(key);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("videoId", videoId);
      fd.append("kind", kind);
      if (sceneId) fd.append("sceneId", sceneId);
      await fetch("/api/dark/upload", { method: "POST", body: fd });
      await onRefresh();
    } finally {
      setBusyKey(null);
    }
  }

  async function sendToWorker(videoId: string) {
    setBusyKey(videoId);
    try {
      await fetch("/api/dark/videos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: videoId, queueForWorker: true }),
      });
      await onRefresh();
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5"
      >
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Film className="h-4 w-4 text-amber-400" />
          Novo Vídeo — Canal Dark (Modo Assistido + Worker)
        </div>
        <div className="grid gap-3 md:grid-cols-4">
          <input
            type="text"
            placeholder="Título ou ideia do vídeo..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="md:col-span-2 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
            required
          />
          <input
            type="text"
            placeholder="Nicho"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
            required
          />
          <div className="flex gap-2">
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as DarkPlatform)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
            >
              <option value="youtube_shorts">Shorts (9:16)</option>
              <option value="reels">Reels (9:16)</option>
              <option value="tiktok">TikTok (9:16)</option>
              <option value="youtube_long">YouTube (16:9)</option>
            </select>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {creating ? "Gerando..." : "Gerar"}
            </button>
          </div>
        </div>
      </form>

      <div className="space-y-4">
        {videos.map((video) => (
          <div
            key={video.id}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-zinc-800 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-300">
                    {video.niche}
                  </span>
                  <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-xs text-zinc-300">
                    {video.platform}
                  </span>
                  <span className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-xs text-indigo-300">
                    {STATUS_LABELS[video.status]}
                  </span>
                </div>
                <h3 className="mt-2 text-lg font-semibold text-zinc-100">{video.title}</h3>
              </div>

              <button
                type="button"
                disabled={busyKey === video.id || video.status === "worker_queued"}
                onClick={() => sendToWorker(video.id)}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {video.status === "worker_queued"
                  ? "Na fila do Worker"
                  : "Enviar p/ Worker PC"}
              </button>
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                  <p className="text-xs font-medium uppercase text-zinc-400">Hook & Roteiro</p>
                  <p className="mt-1 text-sm font-medium text-zinc-200">{video.hook}</p>
                  <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-zinc-400">
                    {video.script}
                  </pre>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-300">
                      <Music className="h-3.5 w-3.5" />
                      Prompt de Música (Google Music)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(`music-${video.id}`, video.musicPrompt)}
                        className="inline-flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-200 hover:bg-zinc-700"
                      >
                        {copiedId === `music-${video.id}` ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" /> Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copiar
                          </>
                        )}
                      </button>
                      <label className="inline-flex cursor-pointer items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-200 hover:bg-zinc-700">
                        <Upload className="h-3 w-3" />
                        {busyKey === `music-${video.id}`
                          ? "Subindo..."
                          : video.musicAssetName
                            ? video.musicAssetName
                            : "Subir MP3"}
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void uploadAsset(video.id, "music", f);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-zinc-300">{video.musicPrompt}</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium uppercase text-zinc-400">
                  Cenas para Google Flow (copie e suba o .mp4 gerado)
                </p>
                {video.scenes.map((scene) => (
                  <div
                    key={scene.id}
                    className="rounded-xl border border-zinc-800 bg-zinc-950 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-zinc-200">
                        Cena {scene.sceneNumber} · {scene.durationSec}s · {scene.cameraNote}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyText(scene.id, scene.visualPromptForFlow)}
                          className="inline-flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-200 hover:bg-zinc-700"
                        >
                          {copiedId === scene.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-400" /> Copiado
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Flow Prompt
                            </>
                          )}
                        </button>
                        <label
                          className={`inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-xs ${
                            scene.assetUploaded
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                          }`}
                        >
                          <Upload className="h-3 w-3" />
                          {busyKey === scene.id
                            ? "Subindo..."
                            : scene.assetUploaded
                              ? scene.assetName || "Clipe OK"
                              : "Subir MP4"}
                          <input
                            type="file"
                            accept="video/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void uploadAsset(video.id, "scene", f, scene.id);
                            }}
                          />
                        </label>
                      </div>
                    </div>
                    <p className="mt-2 text-xs text-zinc-400">{scene.visualPromptForFlow}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4 text-xs text-zinc-400">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 font-medium text-zinc-200">
            <Cpu className="h-4 w-4 text-emerald-400" />
            Worker do PC de Casa ({jobs.filter((j) => j.status === "pending").length} pendente(s))
          </span>
          <code className="rounded bg-zinc-950 px-2 py-1 text-zinc-300">
            node scripts/dark-worker.mjs
          </code>
        </div>
      </div>
    </div>
  );
}
