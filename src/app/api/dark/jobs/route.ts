import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isAuthorizedWorkerOrSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { WorkerJobActionSchema } from "@/lib/schemas";
import { readStore, writeStore } from "@/lib/store";

export async function GET(request: Request) {
  const cookieStore = await cookies();
  if (!isAuthorizedWorkerOrSession(request, cookieStore.get(SESSION_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: "Unauthorized worker" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  const store = await readStore();
  const filtered = status
    ? store.jobs.filter((j) => j.status === status)
    : store.jobs;

  const jobs = filtered.map((job) => {
    const video = store.videos.find((v) => v.id === job.videoId);
    return {
      ...job,
      videoAssets: video
        ? {
            title: video.title,
            niche: video.niche,
            platform: video.platform,
            hook: video.hook,
            musicAssetUrl: video.musicAssetUrl,
            scenes: video.scenes.map((s) => ({
              id: s.id,
              sceneNumber: s.sceneNumber,
              assetUrl: s.assetUrl,
              assetName: s.assetName,
            })),
          }
        : undefined,
    };
  });

  return NextResponse.json({ jobs });
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!isAuthorizedWorkerOrSession(request, cookieStore.get(SESSION_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: "Unauthorized worker" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = WorkerJobActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Payload inválido", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { jobId, action, workerHost, log, outputVideoUrl } = parsed.data;
  const store = await readStore();
  const job = store.jobs.find((j) => j.id === jobId);
  if (!job) {
    return NextResponse.json({ error: "Job não encontrado" }, { status: 404 });
  }

  const video = store.videos.find((v) => v.id === job.videoId);
  const now = new Date().toISOString();

  if (action === "claim") {
    job.status = "claimed";
    job.workerHost = workerHost || "pc-casa";
    job.log = log || `Assumido por ${job.workerHost}`;
    if (video) video.status = "rendering";
  } else if (action === "complete") {
    job.status = "done";
    job.log = log || "Renderização concluída pelo worker.";
    if (video) {
      video.status = "published";
      if (outputVideoUrl) video.outputVideoUrl = outputVideoUrl;
    }
  } else {
    job.status = "failed";
    job.log = log || "Falha reportada pelo worker.";
  }

  job.updatedAt = now;
  if (video) video.updatedAt = now;
  await writeStore(store);

  return NextResponse.json({ job, video });
}
