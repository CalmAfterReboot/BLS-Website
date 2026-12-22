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
          <span className="font-mono text-[11px] text-text-mute">{d.code}</span>
          <span className="font-mono text-[11px] text-text-mute">· {d.layer}</span>
          <DecisionBadge status={d.status} />
        </div>
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-medium text-text text-lg leading-snug">{d.title}</h3>
          <ChevronDown size={18} className="mt-1 flex-shrink-0 text-text-mute transition-transform group-open:rotate-180" aria-hidden="true" />
        </div>
        <p className="mt-2 text-sm text-text-dim leading-relaxed">{d.verdict}</p>
      </summary>

      <div className="px-5 sm:px-6 pb-6 space-y-6 border-t border-border pt-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-md bg-surface-2 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-status-ok">Running today</p>
            <p className="mt-1.5 text-sm text-text-dim leading-relaxed">{d.today}</p>
          </div>
          <div className="rounded-md bg-surface-2 p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-status-info">Target</p>
            <p className="mt-1.5 text-sm text-text-dim leading-relaxed">{d.target}</p>
          </div>
        </div>

        <Block title="Why"><List items={d.why} /></Block>

        {d.alternatives.length > 0 && (
          <Block title="Alternatives considered">
            <dl className="mt-2 space-y-3">
              {d.alternatives.map((a) => (
                <div key={a.option}>
                  <dt className="text-sm text-text">{a.option}</dt>
                  <dd className="text-sm text-text-dim leading-relaxed">{a.reason}</dd>
                </div>
              ))}
            </dl>
          </Block>
        )}

        <Block title="Trade-offs accepted"><List items={d.tradeoffs} /></Block>

        {d.failureModes.length > 0 && (
          <Block title="Failure modes and controls">
            <dl className="mt-2 space-y-3">
              {d.failureModes.map((f) => (
                <div key={f.risk} className="grid grid-cols-1 sm:grid-cols-2 gap-x-6">
                  <dt className="text-sm text-text">{f.risk}</dt>
                  <dd className="text-sm text-text-dim leading-relaxed">{f.control}</dd>
                </div>
              ))}
            </dl>
          </Block>
        )}

        {d.build.length > 0 && <Block title="How it’s built"><List items={d.build} /></Block>}
      </div>
    </details>
  );
}

export function DecisionList({ decisions }: { decisions: Decision[] }) {
  const layers = useMemo(() => ["All", ...Array.from(new Set(decisions.map((d) => d.layer)))], [decisions]);
  const [layer, setLayer] = useState("All");
  const shown = layer === "All" ? decisions : decisions.filter((d) => d.layer === layer);

  // A link such as #d-13 from the component map opens that decision.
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
      <div role="group" aria-label="Filter by layer" className="flex flex-wrap gap-2 mb-6">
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
      <p className="sr-only" aria-live="polite">{shown.length} decisions shown</p>
      <div className="space-y-3">
        {shown.map((d) => <DecisionCard key={d.id} d={d} />)}
      </div>
    </div>
  );
}
