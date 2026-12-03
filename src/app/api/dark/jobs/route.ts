import { NextResponse } from "next/server";
import { WorkerJobActionSchema } from "@/lib/schemas";
import { readStore, writeStore } from "@/lib/store";

function isAuthorizedWorker(request: Request): boolean {
  const secret = process.env.WORKER_SECRET;
  if (!secret) return true;
  return request.headers.get("x-worker-secret") === secret;
}

export async function GET(request: Request) {
  if (!isAuthorizedWorker(request)) {
    return NextResponse.json({ error: "Unauthorized worker" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  const store = await readStore();
  const jobs = status
    ? store.jobs.filter((j) => j.status === status)
    : store.jobs;

  return NextResponse.json({ jobs });
}

export async function POST(request: Request) {
  if (!isAuthorizedWorker(request)) {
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
