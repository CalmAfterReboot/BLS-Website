"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BookOpen, FolderTree, MessageSquare, PanelLeftClose, PanelRightClose, Pin, PinOff, Search, Volume2 } from "lucide-react";
import { AskPanel, type Highlight } from "./AskPanel";
import { ReferencePanel } from "./ReferencePanel";
import * as speech from "../readAloud";

// The members area as a workspace, laid out like an editor. On wide screens:
// an explorer on the left (can be hidden to a thin strip), the page in the
// middle, a docked panel on the right for the assistant (Ask) and the command
// reference (Reference), and a thin activity bar on the far right that opens,
// switches and closes that panel. Below that width the panel is a bottom
// sheet opened from two floating buttons. Highlighting text on the page shows
// a small "Ask" / "Look up" bar next to it.

type Tab = "ask" | "reference";
const OPEN_KEY = "bls-workspace";
const EXCERPT = 8000;

export function Workspace({ assistant, nav, children }: { assistant: boolean; nav: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [explorer, setExplorer] = useState(true);
  const [pinned, setPinned] = useState(true);
  const [tab, setTab] = useState<Tab>(assistant ? "ask" : "reference");
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [floating, setFloating] = useState<{ x: number; y: number; text: string; read: HTMLElement | null } | null>(null);
  const [query, setQuery] = useState("");
  const main = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(OPEN_KEY) ?? "null");
      // First visit on a wide screen: open the panel, as an editor would. After that, remember.
      if (saved ? saved.open : window.innerWidth >= 1536) setOpen(true);
      if (saved?.tab === "reference" || (saved?.tab === "ask" && assistant)) setTab(saved.tab);
      if (saved?.explorer === false) setExplorer(false);
      if (saved?.pinned === false) setPinned(false);
    } catch {}
  }, [assistant]);
  useEffect(() => {
    try {
      localStorage.setItem(OPEN_KEY, JSON.stringify({ open, tab, explorer, pinned }));
    } catch {}
  }, [open, tab, explorer, pinned]);

  // Activity bar: a click opens the panel on that view; a click on the view
  // already showing closes the panel, as in an editor.
  function activate(t: Tab) {
    if (open && tab === t) setOpen(false);
    else {
      setTab(t);
      setOpen(true);
    }
  }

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
        setFloating({ x: Math.min(Math.max(r.left, 8), window.innerWidth - 260), y: Math.min(r.bottom + 8, window.innerHeight - 48), text, read: el.closest<HTMLElement>("[data-markdown] > *") });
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
  function readOut(el: HTMLElement, text: string) {
    speech.play("Highlighted text", speech.selectionBlocks(el, text));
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

  // Column widths on wide screens: explorer (or its strip), page, panel when open, activity bar.
  const left = explorer ? "260px" : "40px";
  const left2 = explorer ? "290px" : "40px";
  const cols = { "--ws": `${left} minmax(0,1fr) ${open ? "400px " : ""}56px`, "--ws-2xl": `${left2} minmax(0,1fr) ${open ? "500px " : ""}56px` } as CSSProperties;

  const actBtn = (t: Tab, label: string, Icon: typeof MessageSquare) => {
    const on = open && tab === t;
    return (
      <button
        type="button"
        onClick={() => activate(t)}
        aria-pressed={on}
        aria-label={on ? `Close ${label}` : `Open ${label}`}
        title={on ? `Close ${label}` : label}
        className={`relative flex w-[52px] flex-col items-center gap-0.5 rounded-md py-2 text-[10px] transition-colors ${on ? "bg-surface-2 text-text" : "text-text-mute hover:bg-surface hover:text-text"}`}
      >
        {on && <span aria-hidden="true" className="absolute -left-[5px] top-1.5 bottom-1.5 w-[2px] rounded bg-accent" />}
        <Icon size={18} aria-hidden="true" />
        {label}
      </button>
    );
  };

  return (
    <div style={cols} className="mx-auto grid max-w-[2200px] grid-cols-1 gap-6 xl:[grid-template-columns:var(--ws)] 2xl:gap-8 2xl:[grid-template-columns:var(--ws-2xl)]">
      {explorer ? (
        <div className="hidden xl:sticky xl:top-28 xl:flex xl:max-h-[calc(100vh-8.5rem)] xl:flex-col xl:self-start">
          <div className="mb-2 flex items-center justify-between pl-2.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-text-mute">Explorer</span>
            <button type="button" onClick={() => setExplorer(false)} aria-label="Hide the explorer" title="Hide the explorer" className="rounded-md p-1.5 text-text-mute hover:bg-surface-2 hover:text-text">
              <PanelLeftClose size={15} aria-hidden="true" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">{nav}</div>
        </div>
      ) : (
        <div className="hidden xl:sticky xl:top-28 xl:flex xl:flex-col xl:items-center xl:self-start xl:border-r xl:border-border">
          <button type="button" onClick={() => setExplorer(true)} aria-label="Show the explorer" title="Show the explorer" className="rounded-md p-2 text-text-mute hover:bg-surface-2 hover:text-text">
            <FolderTree size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      <div ref={main} className="min-w-0">
        {children}
      </div>

      {open && (
        <aside
          aria-label="Workspace panel"
          className={`fixed inset-x-0 bottom-0 z-40 flex h-[72vh] flex-col rounded-t-xl border border-border bg-surface shadow-2xl ${pinned ? "xl:sticky xl:top-28" : "xl:relative xl:inset-auto"} xl:z-auto xl:h-[calc(100vh-8.5rem)] xl:self-start xl:rounded-lg xl:shadow-none`}
        >
          <div className="flex items-center justify-between border-b border-border px-2 py-1.5">
            <div role="tablist" className="flex gap-1 xl:hidden">
              {assistant && tabBtn("ask", "Ask", MessageSquare)}
              {tabBtn("reference", "Reference", BookOpen)}
            </div>
            <h2 className="hidden px-2 text-[11px] font-medium uppercase tracking-wider text-text-mute xl:block">{tab === "ask" && assistant ? "Ask" : "Reference"}</h2>
            <button
              type="button"
              onClick={() => setPinned((v) => !v)}
              aria-pressed={pinned}
              aria-label={pinned ? "Unpin the panel" : "Pin the panel"}
              title={pinned ? "Pinned: stays in view while you scroll. Click to unpin." : "Pin so it stays in view while you scroll"}
              className={`ml-auto mr-1 hidden rounded-md p-1.5 xl:block ${pinned ? "bg-surface-2 text-accent" : "text-text-mute hover:text-text"}`}
            >
              {pinned ? <Pin size={15} aria-hidden="true" /> : <PinOff size={15} aria-hidden="true" />}
            </button>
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

      <nav aria-label="Side panel" className="hidden xl:sticky xl:top-28 xl:flex xl:flex-col xl:items-center xl:gap-1 xl:self-start xl:border-l xl:border-border xl:pl-1">
        {assistant && actBtn("ask", "Ask", MessageSquare)}
        {actBtn("reference", "Reference", BookOpen)}
      </nav>

      {!open && (
        <div className="fixed bottom-6 right-6 z-40 flex gap-2 xl:hidden">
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
          {floating.read && (
            <button type="button" onClick={() => readOut(floating.read!, floating.text)} className="inline-flex items-center gap-1.5 border-r border-border px-3 py-1.5 text-text hover:bg-surface-2">
              <Volume2 size={14} aria-hidden="true" /> Read
            </button>
          )}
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
