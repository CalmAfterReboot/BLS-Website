"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { BookOpen, MessageSquare, PanelRightClose, Search } from "lucide-react";
import { AskPanel, type Highlight } from "./AskPanel";
import { ReferencePanel } from "./ReferencePanel";

// The members area as a workspace, like an editor with a side panel: the
// page stays on the left, and a panel on the right holds the assistant (Ask)
// and the command reference (Reference). Highlighting text on the page shows
// a small "Ask" / "Look up" bar next to it.

type Tab = "ask" | "reference";
const OPEN_KEY = "bls-workspace";
const EXCERPT = 8000;

export function Workspace({ assistant, nav, children }: { assistant: boolean; nav: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<Tab>(assistant ? "ask" : "reference");
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [floating, setFloating] = useState<{ x: number; y: number; text: string } | null>(null);
  const [query, setQuery] = useState("");
  const main = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(OPEN_KEY) ?? "null");
      // First visit on a wide screen: open the panel, as an editor would. After that, remember.
      if (saved ? saved.open : window.innerWidth >= 1536) setOpen(true);
      if (saved?.tab === "reference" || (saved?.tab === "ask" && assistant)) setTab(saved.tab);
    } catch {}
  }, [assistant]);
  useEffect(() => {
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify({ open, tab }));
    } catch {}
  }, [open, tab]);

  const pageText = () => (main.current?.innerText ?? "").replace(/\n{3,}/g, "\n\n");
  const pageContext = useCallback(() => {
    const title = main.current?.querySelector("h1")?.textContent?.trim() || document.title;
    return { path: location.pathname.replace(/^\/vip\/(read|edit)\//, ""), title, excerpt: pageText().slice(0, EXCERPT) };
  }, []);

  // Show the bar when text inside the page (not the panel, not a text box) is highlighted.
  useEffect(() => {
    function onUp() {
      setTimeout(() => {
        const sel = window.getSelection();
        const text = sel?.toString().trim() ?? "";
        if (!sel || sel.rangeCount === 0 || text.length < 2 || text.length > 4000) return setFloating(null);
        const node = sel.anchorNode;
        const el = node instanceof Element ? node : node?.parentElement;
        if (!el || !main.current?.contains(el) || el.closest("textarea, input, [contenteditable=true]")) return setFloating(null);
        const r = sel.getRangeAt(0).getBoundingClientRect();
        setFloating({ x: Math.min(Math.max(r.left, 8), window.innerWidth - 200), y: Math.min(r.bottom + 8, window.innerHeight - 48), text });
      }, 0);
    }
    const hide = () => setFloating(null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
    document.addEventListener("mouseup", onUp);
    document.addEventListener("touchend", onUp);
    document.addEventListener("keyup", onUp);
    window.addEventListener("scroll", hide, { passive: true });
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mouseup", onUp);
      document.removeEventListener("touchend", onUp);
      document.removeEventListener("keyup", onUp);
      window.removeEventListener("scroll", hide);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function askAbout(text: string) {
    const all = pageText();
    const at = all.indexOf(text.slice(0, 200));
    const start = at < 0 ? 0 : Math.max(0, at - EXCERPT / 2);
    const ctx = pageContext();
    setHighlight({ text, path: ctx.path, title: ctx.title, excerpt: all.slice(start, start + EXCERPT) });
    setTab("ask");
    setOpen(true);
    setFloating(null);
  }
  function lookUp(text: string) {
    setQuery(text.split(/\s+/).slice(0, 4).join(" "));
    setTab("reference");
    setOpen(true);
    setFloating(null);
  }

  const tabBtn = (t: Tab, label: string, Icon: typeof MessageSquare) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === t}
      onClick={() => setTab(t)}
      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors ${tab === t ? "bg-surface-2 text-text" : "text-text-mute hover:text-text"}`}
    >
      <Icon size={14} aria-hidden="true" /> {label}
    </button>
  );

  return (
    <div
      className={`mx-auto grid grid-cols-1 gap-8 ${
        open
          ? "max-w-[1920px] xl:grid-cols-[210px_minmax(0,1fr)_400px] 2xl:grid-cols-[230px_minmax(0,1fr)_500px]"
          : "max-w-[1480px] xl:grid-cols-[210px_minmax(0,1fr)] 2xl:grid-cols-[230px_minmax(0,1fr)]"
      }`}
    >
      <div className="hidden xl:sticky xl:top-28 xl:block xl:max-h-[calc(100vh-8.5rem)] xl:self-start xl:overflow-y-auto xl:pr-1">{nav}</div>

      <div ref={main} className="min-w-0">
        {children}
      </div>

      {open && (
        <aside
          aria-label="Workspace panel"
          className="fixed inset-x-0 bottom-0 z-40 flex h-[72vh] flex-col rounded-t-xl border border-border bg-surface shadow-2xl xl:sticky xl:top-28 xl:z-auto xl:h-[calc(100vh-8.5rem)] xl:self-start xl:rounded-lg xl:shadow-none"
        >
          <div className="flex items-center justify-between border-b border-border px-2 py-1.5">
            <div role="tablist" className="flex gap-1">
              {assistant && tabBtn("ask", "Ask", MessageSquare)}
              {tabBtn("reference", "Reference", BookOpen)}
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close the panel" className="rounded-md p-1.5 text-text-mute hover:text-text">
              <PanelRightClose size={16} aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1">
            {/* Both stay mounted so a running answer or search survives a tab switch. */}
            <div className={tab === "ask" && assistant ? "h-full" : "hidden"}>
              {assistant && <AskPanel highlight={highlight} clearHighlight={() => setHighlight(null)} pageContext={pageContext} />}
            </div>
            <div className={tab === "reference" ? "h-full" : "hidden"}>
              <ReferencePanel query={query} setQuery={setQuery} />
            </div>
          </div>
        </aside>
      )}

      {!open && (
        <div className="fixed bottom-6 right-6 z-40 flex gap-2">
          {assistant && (
            <button type="button" onClick={() => { setTab("ask"); setOpen(true); }} className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-surface shadow-lg hover:bg-accent-strong">
              <MessageSquare size={15} aria-hidden="true" /> Ask
            </button>
          )}
          <button type="button" onClick={() => { setTab("reference"); setOpen(true); }} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-sm text-text shadow-lg hover:border-accent/60">
            <BookOpen size={15} aria-hidden="true" /> Reference
          </button>
        </div>
      )}

      {floating && (
        <div
          role="toolbar"
          aria-label="Highlighted text"
          style={{ left: floating.x, top: floating.y }}
          className="fixed z-50 flex overflow-hidden rounded-md border border-border bg-surface text-sm shadow-xl"
          onMouseDown={(e) => e.preventDefault()}
        >
          {assistant && (
            <button type="button" onClick={() => askAbout(floating.text)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-text hover:bg-surface-2">
              <MessageSquare size={14} aria-hidden="true" /> Ask
            </button>
          )}
          <button type="button" onClick={() => lookUp(floating.text)} className="inline-flex items-center gap-1.5 border-l border-border px-3 py-1.5 text-text-dim hover:bg-surface-2 hover:text-text">
            <Search size={14} aria-hidden="true" /> Look up
          </button>
        </div>
      )}
    </div>
  );
}
