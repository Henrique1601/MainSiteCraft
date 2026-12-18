import { NextResponse } from "next/server";
import { isAuthorizedSession } from "@/lib/auth";
import {
  CreateSiteItemInputSchema,
  UpdateSiteItemInputSchema,
  type SiteItem,
} from "@/lib/schemas";
import { readStore, writeStore } from "@/lib/store";

async function tryForwardToRemote(item: SiteItem): Promise<boolean> {
  const target =
    item.site === "crm"
      ? process.env.PROSPECTOR_API_URL?.replace(/\/$/, "")
      : process.env.SOCIALCRAFT_URL?.replace(/\/$/, "");
  if (!target) return false;

  const endpoint = item.site === "crm" ? `${target}/api/leads` : `${target}/api/posts`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (item.site === "crm" && process.env.PROSPECTOR_API_KEY) {
      headers.Authorization = `Bearer ${process.env.PROSPECTOR_API_KEY}`;
    }
    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        title: item.title,
        name: item.title,
        meta: item.meta,
        status: item.status,
      }),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  if (!(await isAuthorizedSession())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateSiteItemInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const newItem: SiteItem = {
    id: `item-${Date.now().toString(36)}`,
    site: parsed.data.site,
    title: parsed.data.title,
    meta: parsed.data.meta || "Criado pelo MainSiteCraft",
    status: parsed.data.status,
    scheduledDate: parsed.data.scheduledDate || undefined,
    syncedToRemote: false,
    createdAt: new Date().toISOString(),
  };

  newItem.syncedToRemote = await tryForwardToRemote(newItem);

  const store = await readStore();
  store.siteItems.unshift(newItem);
  await writeStore(store);

  return NextResponse.json({ item: newItem }, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!(await isAuthorizedSession())) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = UpdateSiteItemInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  const store = await readStore();
  const item = store.siteItems.find((i) => i.id === parsed.data.id);
  if (!item) {
    return NextResponse.json({ error: "Item não encontrado" }, { status: 404 });
  }

  if (parsed.data.status !== undefined) item.status = parsed.data.status;
  if (parsed.data.scheduledDate !== undefined) item.scheduledDate = parsed.data.scheduledDate;
  await writeStore(store);

  return NextResponse.json({ item });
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
  store.siteItems = store.siteItems.filter((i) => i.id !== id);
  await writeStore(store);

  return NextResponse.json({ deleted: id });
}
