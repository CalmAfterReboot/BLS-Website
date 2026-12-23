"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";
import type { Decision } from "@/data/architecture";
import { DecisionBadge } from "./StatusBadge";

function List({ items }: { items: string[] }) {
  return (
    <ul className="mt-2 space-y-1.5 list-disc pl-5 marker:text-text-mute">
      {items.map((x) => (
        <li key={x} className="text-sm text-text-dim leading-relaxed">{x}</li>
      ))}
    </ul>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h4 className="text-xs font-medium uppercase tracking-wider text-text-mute">{title}</h4>
      {children}
    </div>
  );
}

function DecisionCard({ d }: { d: Decision }) {
  return (
    <details id={d.id} className="group rounded-lg border border-border bg-surface open:border-text-mute/60 transition-colors scroll-mt-24">
      <summary className="cursor-pointer list-none p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="text-xs text-text-mute">{d.area}</span>
          <DecisionBadge status={d.status} />
          {d.proof && (
            <a
              href={d.proof.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-xs text-status-ok underline underline-offset-2 hover:text-text"
            >
              Proven {d.proof.date}
            </a>
          )}
        </div>
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-medium text-text text-lg leading-snug">{d.title}</h3>
          <ChevronDown size={18} className="mt-1 flex-shrink-0 text-text-mute transition-transform group-open:rotate-180" aria-hidden="true" />
        </div>
        <p className="mt-2 text-sm text-text-dim leading-relaxed">{d.what}</p>
      </summary>

      <div className="px-5 sm:px-6 pb-6 space-y-6 border-t border-border pt-5">
        <Block title="Why"><List items={d.why} /></Block>
        <Block title="Skills">
          <ul className="mt-2 flex flex-wrap gap-2">
            {d.skills.map((k) => (
              <li key={k} className="rounded-full border border-border px-2.5 py-1 text-xs text-text-dim">{k}</li>
            ))}
          </ul>
        </Block>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-md bg-surface-2 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-status-ok">Now</p>
            <p className="mt-1.5 text-sm text-text-dim leading-relaxed">{d.now}</p>
          </div>
          <div className="rounded-md bg-surface-2 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-status-info">Next</p>
            <p className="mt-1.5 text-sm text-text-dim leading-relaxed">{d.next}</p>
          </div>
        </div>
      </div>
    </details>
  );
}

export function DecisionList({ decisions }: { decisions: Decision[] }) {
  const layers = useMemo(() => ["All", ...Array.from(new Set(decisions.map((d) => d.area)))], [decisions]);
  const [layer, setLayer] = useState("All");
  const shown = layer === "All" ? decisions : decisions.filter((d) => d.area === layer);

  // A link such as #talos-cluster opens that part.
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!decisions.some((d) => d.id === id)) return;
      setLayer("All");
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (el instanceof HTMLDetailsElement) {
          el.open = true;
          el.scrollIntoView({ block: "start" });
        }
      });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [decisions]);

  return (
    <div>
      <div role="group" aria-label="Filter by area" className="flex flex-wrap gap-2 mb-6">
        {layers.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLayer(l)}
            aria-pressed={layer === l}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm border transition-colors",
              layer === l
                ? "border-accent text-text bg-accent/10"
                : "border-border text-text-dim hover:text-text"
            )}
          >
            {l}
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{shown.length} parts shown</p>
      <div className="space-y-3">
        {shown.map((d) => <DecisionCard key={d.id} d={d} />)}
      </div>
    </div>
  );
}
