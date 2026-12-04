import type { SiteConnectorSummary } from "./schemas";

async function fetchJsonWithTimeout(url: string, headers?: Record<string, string>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(url, { headers, signal: controller.signal, cache: "no-store" });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function getCrmSummary(): Promise<SiteConnectorSummary> {
  const baseUrl =
    process.env.PROSPECTOR_API_URL?.replace(/\/$/, "") ||
    "https://api-prospector-henrique1601s-projects.vercel.app";
  const webUrl =
    process.env.PROSPECTOR_WEB_URL ||
    "https://web-sigma-seven-fczm4c576k.vercel.app";

  if (baseUrl) {
    const headers = process.env.PROSPECTOR_API_KEY
      ? { Authorization: `Bearer ${process.env.PROSPECTOR_API_KEY}` }
      : undefined;
    const data = await fetchJsonWithTimeout(`${baseUrl}/api/leads?limit=4`, headers);
    if (data && Array.isArray(data.items ?? data)) {
      const items = (data.items ?? data).slice(0, 4) as Array<{
        name?: string;
        company?: string;
        stage?: string;
        status?: string;
      }>;
      return {
        id: "crm",
        name: "Prospector CRM",
        repo: "Henrique1601/Prospector-crm",
        source: "live",
        url: webUrl,
        metrics: [
          { label: "Leads carregados", value: String(data.total ?? items.length) },
          { label: "Status API", value: "Online" },
        ],
        recentItems: items.map((item) => ({
          title: item.company || item.name || "Lead B2B",
          meta: item.name || "Prospecção ativa",
          status: item.stage || item.status || "ativo",
        })),
      };
    }
  }

  return {
    id: "crm",
    name: "Prospector CRM",
    repo: "Henrique1601/Prospector-crm",
    source: "demo",
    url: webUrl,
    metrics: [
      { label: "Leads ativos", value: "34" },
      { label: "Follow-ups hoje", value: "7" },
    ],
    recentItems: [
      { title: "Clínica Vida & Saúde", meta: "WhatsApp · Follow-up 16h", status: "qualificado" },
      { title: "Construtora Horizonte", meta: "E-mail enviado", status: "proposta" },
      { title: "Studio Pilates Santos", meta: "Mapeado via Google Maps", status: "novo" },
    ],
  };
}

export async function getSocialCraftSummary(): Promise<SiteConnectorSummary> {
  const baseUrl =
    process.env.SOCIALCRAFT_URL?.replace(/\/$/, "") ||
    "https://socialcraft-eight.vercel.app";
  const webUrl = baseUrl;

  if (baseUrl) {
    const data = await fetchJsonWithTimeout(`${baseUrl}/api/posts?limit=4`);
    if (data && Array.isArray(data.posts ?? data)) {
      const posts = (data.posts ?? data).slice(0, 4) as Array<{
        title?: string;
        platform?: string;
        status?: string;
      }>;
      return {
        id: "socialcraft",
        name: "SocialCraft Studio",
        repo: "Henrique1601/socialcraft",
        source: "live",
        url: webUrl,
        metrics: [
          { label: "Posts na fila", value: String(posts.length) },
          { label: "Status API", value: "Online" },
        ],
        recentItems: posts.map((p) => ({
          title: p.title || "Post Social",
          meta: p.platform || "Instagram / LinkedIn",
          status: p.status || "agendado",
        })),
      };
    }
  }

  return {
    id: "socialcraft",
    name: "SocialCraft Studio",
    repo: "Henrique1601/socialcraft",
    source: "demo",
    url: webUrl,
    metrics: [
      { label: "Posts agendados", value: "12" },
      { label: "Canais", value: "IG · LinkedIn" },
    ],
    recentItems: [
      { title: "Carrossel: Como IA reduz custos B2B", meta: "LinkedIn · Amanhã 09:00", status: "agendado" },
      { title: "Mockup 3D: Lançamento AppCraft", meta: "Instagram · Hoje 19:30", status: "pronto" },
      { title: "Reel: Bastidores do EscriCraft", meta: "Instagram · Rascunho", status: "rascunho" },
    ],
  };
}
