import { NextResponse } from "next/server";
import { isAuthorizedSession, isAuthorizedWorkerOrSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { cookies } from "next/headers";
import {
  CreateDarkVideoInputSchema,
  UpdateDarkVideoInputSchema,
  type DarkVideoProject,
  type WorkerJob,
} from "@/lib/schemas";
import { buildGeneratedDarkAssets, readStore, writeStore } from "@/lib/store";

export async function GET() {
  if (!(await isAuthorizedSession())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const store = await readStore();
  return NextResponse.json({ videos: store.videos });
}

export async function POST(request: Request) {
  if (!(await isAuthorizedSession())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateDarkVideoInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { title, niche, platform, scheduledDate } = parsed.data;
  const generated = buildGeneratedDarkAssets(title, niche, platform);
  const now = new Date().toISOString();

  const newVideo: DarkVideoProject = {
    id: `vid-${Date.now().toString(36)}`,
    title,
    niche,
    platform,
    status: "prompts_ready",
    scheduledDate,
    ...generated,
    updatedAt: now,
  };

  const store = await readStore();
  store.videos.unshift(newVideo);
  await writeStore(store);

  return NextResponse.json({ video: newVideo }, { status: 201 });
}

export async function PATCH(request: Request) {
  const cookieStore = await cookies();
  if (!isAuthorizedWorkerOrSession(request, cookieStore.get(SESSION_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = UpdateDarkVideoInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Atualização inválida", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const store = await readStore();
  const video = store.videos.find((v) => v.id === input.id);
  if (!video) {
    return NextResponse.json({ error: "Vídeo não encontrado" }, { status: 404 });
  }

  if (input.status) video.status = input.status;
  if (input.hook !== undefined) video.hook = input.hook;
  if (input.script !== undefined) video.script = input.script;
  if (input.musicPrompt !== undefined) video.musicPrompt = input.musicPrompt;
  if (input.musicAssetName !== undefined) video.musicAssetName = input.musicAssetName;
  if (input.musicAssetUrl !== undefined) video.musicAssetUrl = input.musicAssetUrl;
  if (input.outputVideoUrl !== undefined) video.outputVideoUrl = input.outputVideoUrl;
  if (input.scheduledDate !== undefined) video.scheduledDate = input.scheduledDate;

  if (input.sceneId) {
    const scene = video.scenes.find((s) => s.id === input.sceneId);
    if (scene) {
      if (input.visualPromptForFlow !== undefined) {
        scene.visualPromptForFlow = input.visualPromptForFlow;
      }
      if (input.assetUploaded !== undefined) scene.assetUploaded = input.assetUploaded;
      if (input.assetName !== undefined) scene.assetName = input.assetName;
      if (input.assetUrl !== undefined) scene.assetUrl = input.assetUrl;
      const allUploaded = video.scenes.every((s) => s.assetUploaded);
      if (allUploaded && video.status === "prompts_ready") {
        video.status = "assets_uploaded";
      }
    }
  }

  if (input.queueForWorker) {
    const taskType = input.taskType ?? "assemble_ffmpeg";
    const job: WorkerJob = {
      id: `job-${Date.now().toString(36)}`,
      videoId: video.id,
      videoTitle: video.title,
      taskType,
      status: "pending",
      log:
        taskType === "generate_ai_script"
          ? "Aguardando Ollama local gerar roteiro e prompts."
          : "Enviado para a fila de montagem FFmpeg.",
      updatedAt: new Date().toISOString(),
    };
    store.jobs.unshift(job);
    video.workerJobId = job.id;
    if (taskType === "assemble_ffmpeg") {
      video.status = "worker_queued";
    }
  }

  video.updatedAt = new Date().toISOString();
  await writeStore(store);

  return NextResponse.json({ video, jobs: store.jobs });
}

export async function DELETE(request: Request) {
  if (!(await isAuthorizedSession())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "id obrigatório" }, { status: 400 });
  }

  const store = await readStore();
  store.videos = store.videos.filter((v) => v.id !== id);
  store.jobs = store.jobs.filter((j) => j.videoId !== id);
  await writeStore(store);

  return NextResponse.json({ deleted: id });
}
