"use client";

import { useState } from "react";
import { ExternalLink, Globe, LayoutList, Plus, Trash2 } from "lucide-react";
import type { SiteConnectorSummary } from "@/lib/schemas";

interface EmbeddedSiteWorkspaceProps {
  site: SiteConnectorSummary;
  itemNoun: string;
  defaultStatus: string;
  onRefresh: () => Promise<void>;
}

const STATUS_OPTIONS = ["novo", "qualificado", "proposta", "agendado", "pronto", "concluído"];

export function EmbeddedSiteWorkspace({
  site,
  itemNoun,
  defaultStatus,
  onRefresh,
}: EmbeddedSiteWorkspaceProps) {
  const [mode, setMode] = useState<"panel" | "iframe">("panel");
  const [title, setTitle] = useState("");
  const [meta, setMeta] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleAddQuickItem(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await fetch("/api/sites/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site: site.id,
          title: title.trim(),
          meta: meta.trim(),
          status: defaultStatus,
          scheduledDate: scheduledDate || undefined,
        }),
      });
      setTitle("");
      setMeta("");
      setScheduledDate("");
      await onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(id: string, status: string) {
    await fetch("/api/sites/items", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await onRefresh();
  }

  async function handleDelete(id: string) {
    await fetch(`/api/sites/items?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await onRefresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-zinc-100">{site.name}</h2>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                site.source === "live"
                  ? "bg-emerald-500/15 text-emerald-300"
                  : "bg-zinc-800 text-zinc-400"
              }`}
            >
              {site.source === "live" ? "Live API" : "Modo Demo"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-zinc-400">{site.url}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
            <button
              type="button"
              onClick={() => setMode("panel")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                mode === "panel"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              Painel Integrado
            </button>
            <button
              type="button"
              onClick={() => setMode("iframe")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                mode === "iframe"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              Site ao Vivo (Vercel)
            </button>
          </div>

          <a
            href={site.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 hover:border-indigo-500"
          >
            Nova aba <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {mode === "iframe" ? (
        <div className="space-y-2">
          <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
            <iframe
              src={site.url}
              title={site.name}
              className="h-[72vh] w-full border-0"
              loading="lazy"
            />
          </div>
          <p className="text-xs text-zinc-500">
            Se a Vercel pedir login SSO dentro do quadro, desative{" "}
            <code className="text-zinc-300">Vercel Authentication</code> nas configurações
            do projeto ou clique em <strong className="text-zinc-300">Nova aba</strong>.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {site.metrics.map((m) => (
              <div
                key={m.label}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <p className="text-xs text-zinc-400">{m.label}</p>
                <p className="mt-1 text-2xl font-semibold text-zinc-100">{m.value}</p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddQuickItem}
            className="flex flex-wrap gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4"
          >
            <input
              type="text"
              placeholder={`Novo ${itemNoun}...`}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="min-w-[180px] flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
              required
            />
            <input
              type="text"
              placeholder="Detalhes / Canal / Horário"
              value={meta}
              onChange={(e) => setMeta(e.target.value)}
              className="min-w-[160px] flex-1 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              {saving ? "Salvando..." : "Salvar"}
            </button>
          </form>

          <div className="space-y-2 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">
              Itens recentes — {site.name}
            </p>
            {site.recentItems.map((item, idx) => (
              <div
                key={item.id ?? `${item.title}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-zinc-100">{item.title}</p>
                  <p className="truncate text-xs text-zinc-400">
                    {item.meta}
                    {item.scheduledDate ? ` · ${item.scheduledDate}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {item.id ? (
                    <>
                      <select
                        value={item.status}
                        onChange={(e) => void handleStatusChange(item.id!, e.target.value)}
                        className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-200"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id!)}
                        className="rounded-md p-1 text-rose-400 hover:bg-zinc-900"
                        title="Excluir item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <span className="shrink-0 rounded-md bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300">
                      {item.status}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
