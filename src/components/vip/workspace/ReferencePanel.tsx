"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Pencil, Search, X } from "lucide-react";
import { CompactMarkdown } from "./CompactMarkdown";

// The "Reference" tab: a quick refresher and command list for each tool in
// the course. The sheets are private pages under reference/ in the content
// repo, so they are edited like any other page and load only after sign-in.

interface Sheet {
  path: string;
  title: string;
  body: string;
}

interface Section {
  sheet: Sheet;
  heading: string;
  text: string;
}

let cache: Sheet[] | null = null;
const PICK_KEY = "bls-reference-sheet";

function sections(sheet: Sheet): Section[] {
  const parts = sheet.body.split(/^(?=##\s)/m);
  return parts.map((p) => {
    const m = p.match(/^##\s+(.+)$/m);
    return { sheet, heading: m ? m[1].trim() : sheet.title, text: p };
  });
}

export function ReferencePanel({ query, setQuery }: { query: string; setQuery: (q: string) => void }) {
  const [sheets, setSheets] = useState<Sheet[] | null>(cache);
  const [error, setError] = useState<string | null>(null);
  const [pick, setPick] = useState<string>("");

  useEffect(() => {
    try {
      setPick(localStorage.getItem(PICK_KEY) ?? "");
    } catch {}
    if (cache) return;
    fetch("/api/vip/reference", { headers: { accept: "application/json" } })
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok || !Array.isArray(j?.sheets)) throw new Error(typeof j?.error === "string" ? j.error : "The reference could not be loaded.");
        cache = j.sheets as Sheet[];
        setSheets(cache);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  const current = sheets?.find((s) => s.path === pick) ?? sheets?.[0] ?? null;

  const hits = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!sheets || words.length === 0) return null;
    return sheets.flatMap(sections).filter((s) => {
      const hay = `${s.sheet.title} ${s.text}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    }).slice(0, 25);
  }, [sheets, query]);

  const choose = (path: string) => {
    setPick(path);
    setQuery("");
    try {
      localStorage.setItem(PICK_KEY, path);
    } catch {}
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-2 border-b border-border p-3">
        <label className="flex items-center gap-2 rounded-md border border-border bg-base px-2.5 py-1.5 focus-within:border-accent/60">
          <Search size={14} className="text-text-mute" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search every sheet, for example: rollout undo"
            aria-label="Search the reference"
            className="w-full bg-transparent text-sm text-text placeholder:text-text-mute focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-text-mute hover:text-text">
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </label>
        {sheets && sheets.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {sheets.map((s) => (
              <button
                key={s.path}
                type="button"
                onClick={() => choose(s.path)}
                className={`rounded px-2 py-0.5 text-[12px] transition-colors ${!hits && current?.path === s.path ? "bg-accent text-surface" : "bg-surface-2 text-text-dim hover:text-text"}`}
              >
                {s.title}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {error && <p className="text-sm text-status-warning">{error}</p>}
        {!error && !sheets && <p className="text-sm text-text-mute animate-pulse">Loading the reference…</p>}
        {sheets && sheets.length === 0 && <p className="text-sm text-text-dim">No reference sheets yet. Add pages under reference/ in the private repo.</p>}
        {hits && (
          <>
            <p className="mb-2 text-[12px] text-text-mute">{hits.length === 0 ? "Nothing matches. Try fewer words, or ask the assistant." : `${hits.length} matching section${hits.length === 1 ? "" : "s"}`}</p>
            {hits.map((h, i) => (
              <div key={i} className="mb-4 border-b border-border/60 pb-2">
                <button type="button" onClick={() => choose(h.sheet.path)} className="text-[11px] uppercase tracking-wide text-accent hover:text-accent-strong">
                  {h.sheet.title}
                </button>
                <CompactMarkdown source={h.text} />
              </div>
            ))}
          </>
        )}
        {!hits && current && (
          <>
            <div className="mb-1 flex items-center justify-end gap-3 text-[12px] text-text-mute">
              <Link href={`/vip/read/${current.path.replace(/\.md$/, "")}`} className="inline-flex items-center gap-1 hover:text-text">
                <ExternalLink size={12} aria-hidden="true" /> Open as a page
              </Link>
              <Link href={`/vip/edit/${current.path.replace(/\.md$/, "")}`} className="inline-flex items-center gap-1 hover:text-text">
                <Pencil size={12} aria-hidden="true" /> Edit
              </Link>
            </div>
            <CompactMarkdown source={current.body} />
          </>
        )}
      </div>
    </div>
  );
}
