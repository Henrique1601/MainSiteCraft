import { NextResponse } from "next/server";
import { isAuthorizedSession } from "@/lib/auth";
import { CreateSiteItemInputSchema, type SiteItem } from "@/lib/schemas";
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
    syncedToRemote: false,
    createdAt: new Date().toISOString(),
  };

  newItem.syncedToRemote = await tryForwardToRemote(newItem);

  const store = await readStore();
  store.siteItems.unshift(newItem);
  await writeStore(store);

  return NextResponse.json({ item: newItem }, { status: 201 });
}
