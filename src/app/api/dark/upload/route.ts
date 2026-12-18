import { promises as fs } from "node:fs";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isAuthorizedWorkerOrSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { readStore, writeStore } from "@/lib/store";

const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

function safeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
}

async function saveBlob(key: string, buffer: Buffer, contentType: string) {
  if (process.env.NETLIFY === "true") {
    try {
      const store = getStore("mainsitecraft-assets");
      await store.set(key, new Blob([new Uint8Array(buffer)], { type: contentType }));
      return;
    } catch {
      // Fallback to local filesystem if Blobs context unavailable
    }
  }
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, key), buffer);
}

async function loadBlob(key: string): Promise<Uint8Array | null> {
  const safeKey = path.basename(key);
  if (process.env.NETLIFY === "true") {
    try {
      const store = getStore("mainsitecraft-assets");
      const data = await store.get(safeKey, { type: "arrayBuffer" });
      if (data) return new Uint8Array(data);
    } catch {
      // Fallback to local filesystem
    }
  }
  try {
    const buf = await fs.readFile(path.join(UPLOAD_DIR, safeKey));
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const cookieStore = await cookies();
  if (!isAuthorizedWorkerOrSession(request, cookieStore.get(SESSION_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key");
  if (!key) {
    return NextResponse.json({ error: "Parâmetro key obrigatório" }, { status: 400 });
  }

  const bytes = await loadBlob(key);
  if (!bytes) {
    return NextResponse.json({ error: "Arquivo não encontrado" }, { status: 404 });
  }

  const ext = path.extname(key).toLowerCase();
  const contentType =
    ext === ".mp3"
      ? "audio/mpeg"
      : ext === ".wav"
        ? "audio/wav"
        : "video/mp4";

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `inline; filename="${path.basename(key)}"`,
    },
  });
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!isAuthorizedWorkerOrSession(request, cookieStore.get(SESSION_COOKIE_NAME)?.value)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json({ error: "Envie multipart/form-data" }, { status: 400 });
  }

  const file = formData.get("file");
  const videoId = String(formData.get("videoId") || "");
  const kind = String(formData.get("kind") || "scene");
  const sceneId = String(formData.get("sceneId") || "");

  if (!(file instanceof File) || !videoId) {
    return NextResponse.json({ error: "Arquivo e videoId obrigatórios" }, { status: 400 });
  }

  const store = await readStore();
  const video = store.videos.find((v) => v.id === videoId);
  if (!video) {
    return NextResponse.json({ error: "Vídeo não encontrado" }, { status: 404 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const key = `${videoId}_${Date.now().toString(36)}_${safeFileName(file.name)}`;
  await saveBlob(key, buffer, file.type || "application/octet-stream");

  const assetUrl = `/api/dark/upload?key=${encodeURIComponent(key)}`;

  if (kind === "output") {
    video.outputVideoUrl = assetUrl;
    video.status = "published";
  } else if (kind === "music") {
    video.musicAssetName = file.name;
    video.musicAssetUrl = assetUrl;
  } else if (sceneId) {
    const scene = video.scenes.find((s) => s.id === sceneId);
    if (scene) {
      scene.assetUploaded = true;
      scene.assetName = file.name;
      scene.assetUrl = assetUrl;
    }
    if (video.scenes.every((s) => s.assetUploaded) && video.status === "prompts_ready") {
      video.status = "assets_uploaded";
    }
  }

  video.updatedAt = new Date().toISOString();
  await writeStore(store);

  return NextResponse.json({ assetUrl, fileName: file.name, video });
}
