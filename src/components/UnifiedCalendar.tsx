"use client";

import { Calendar, Film, Share2, Users } from "lucide-react";
import type { DarkVideoProject, SiteConnectorSummary } from "@/lib/schemas";

interface UnifiedCalendarProps {
  videos: DarkVideoProject[];
  connectors: { crm: SiteConnectorSummary; socialcraft: SiteConnectorSummary };
  onOpenSection: (section: "dark" | "crm" | "socialcraft") => void;
}

interface CalendarEntry {
  id: string;
  date: string;
  source: "dark" | "crm" | "socialcraft";
  label: string;
  title: string;
  status: string;
}

export function UnifiedCalendar({
  videos,
  connectors,
  onOpenSection,
}: UnifiedCalendarProps) {
  const entries: CalendarEntry[] = [
    ...videos.map((v) => ({
      id: v.id,
      date: v.scheduledDate || "Sem data",
      source: "dark" as const,
      label: "Canal Dark",
      title: v.title,
      status: v.status,
    })),
    ...connectors.crm.recentItems.map((item, idx) => ({
      id: item.id || `crm-${idx}`,
      date: item.scheduledDate || "Sem data",
      source: "crm" as const,
      label: "CRM",
      title: item.title,
      status: item.status,
    })),
    ...connectors.socialcraft.recentItems.map((item, idx) => ({
      id: item.id || `soc-${idx}`,
      date: item.scheduledDate || "Sem data",
      source: "socialcraft" as const,
      label: "SocialCraft",
      title: item.title,
      status: item.status,
    })),
  ];

  const grouped = new Map<string, CalendarEntry[]>();
  for (const entry of entries) {
    const list = grouped.get(entry.date) ?? [];
    list.push(entry);
    grouped.set(entry.date, list);
  }

  const sortedDates = Array.from(grouped.keys()).sort((a, b) => {
    if (a === "Sem data") return 1;
    if (b === "Sem data") return -1;
    return a.localeCompare(b);
  });

  function badgeIcon(source: CalendarEntry["source"]) {
    if (source === "dark") return <Film className="h-3.5 w-3.5 text-amber-400" />;
    if (source === "crm") return <Users className="h-3.5 w-3.5 text-cyan-400" />;
    return <Share2 className="h-3.5 w-3.5 text-violet-400" />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
          <Calendar className="h-4 w-4 text-indigo-400" />
          Calendário Unificado (CRM · SocialCraft · Canal Dark)
        </div>
        <span className="text-xs text-zinc-400">{entries.length} itens</span>
      </div>

      <div className="space-y-4">
        {sortedDates.map((date) => (
          <div
            key={date}
            className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4"
          >
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              {date}
            </h3>
            <div className="space-y-2">
              {grouped.get(date)?.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onOpenSection(entry.source)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-left text-xs transition hover:border-indigo-500/50"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {badgeIcon(entry.source)}
                    <span className="shrink-0 rounded bg-zinc-800 px-2 py-0.5 text-[11px] text-zinc-300">
                      {entry.label}
                    </span>
                    <span className="truncate font-medium text-zinc-100">
                      {entry.title}
                    </span>
                  </div>
                  <span className="shrink-0 rounded bg-indigo-500/10 px-2 py-0.5 text-indigo-300">
                    {entry.status}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
