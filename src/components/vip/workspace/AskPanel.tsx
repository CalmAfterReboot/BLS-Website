"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw, Send, Square, X } from "lucide-react";
import { CompactMarkdown } from "./CompactMarkdown";

// The "Ask" tab. Sends the conversation, plus the highlighted text and the
// page around it, to /api/vip/assistant and shows the answer as it streams.
// Only the question, the highlight and page text leave the browser; the
// server adds the instructions and the key.

export interface Highlight {
  text: string;
  path: string;
  title: string;
  excerpt: string;
}

interface Turn {
  role: "user" | "assistant";
  content: string;
  quote?: string;
  error?: boolean;
}

const STORE_KEY = "bls-ask-conversation";
const QUICK = ["Explain this simply", "Why is it done this way?", "What can go wrong, and how do I check?", "Show me a worked example"];

export function AskPanel({ highlight, clearHighlight, pageContext }: { highlight: Highlight | null; clearHighlight: () => void; pageContext: () => Omit<Highlight, "text"> }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  // Keep the conversation for this browser tab, across page changes and reloads.
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORE_KEY);
      if (saved) setTurns(JSON.parse(saved));
    } catch {}
  }, []);
  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(turns.slice(-20)));
    } catch {}
    end.current?.scrollIntoView({ block: "end" });
  }, [turns]);
  useEffect(() => {
    if (highlight) box.current?.focus();
  }, [highlight]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    const ctx = highlight ?? { ...pageContext(), text: "" };
    const userTurn: Turn = { role: "user", content: q, quote: highlight?.text };
    const history = [...turns.filter((t) => !t.error), userTurn].slice(-12);
    setTurns((t) => [...t, userTurn, { role: "assistant", content: "" }]);
    setInput("");
    clearHighlight();
    setBusy(true);
    const ctrl = new AbortController();
    abort.current = ctrl;
    const fail = (msg: string) => setTurns((t) => [...t.slice(0, -1), { role: "assistant", content: msg, error: true }]);
    try {
      const res = await fetch("/api/vip/assistant", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          // Earlier highlights are folded into the question text so follow-ups keep their meaning.
          messages: history.map((t) => ({ role: t.role, content: t.quote && t !== userTurn ? `About: "${t.quote.slice(0, 500)}"\n\n${t.content}` : t.content })),
          context: { path: ctx.path, title: ctx.title, selection: ctx.text, excerpt: ctx.excerpt },
        }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null);
        fail(typeof j?.error === "string" ? j.error : "The assistant could not answer. Try again in a moment.");
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        setTurns((t) => [...t.slice(0, -1), { role: "assistant", content: text }]);
      }
    } catch (e) {
      if ((e as Error)?.name === "AbortError") setTurns((t) => [...t.slice(0, -1), { role: "assistant", content: `${t[t.length - 1]?.content ?? ""}\n\n_Stopped._` }]);
      else fail("The connection dropped. Try again.");
    } finally {
      setBusy(false);
      abort.current = null;
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {turns.length === 0 && (
          <div className="text-sm text-text-dim">
            <p className="text-text">Ask about anything.</p>
            <p className="mt-2">Highlight text on the page, such as a command, an error or a term, then press <span className="text-text">Ask</span>. The assistant sees the page you are on.</p>
            <p className="mt-2 text-text-mute">Answers can be wrong. Check commands before you run them, and never paste secrets here.</p>
          </div>
        )}
        {turns.map((t, i) => (
          <div key={i} className={t.role === "user" ? "mb-3 ml-6 rounded-md bg-surface-2 px-3 py-2" : "mb-4"}>
            {t.quote && <p className="mb-1.5 border-l-2 border-accent pl-2 text-[12px] italic text-text-mute line-clamp-3">{t.quote}</p>}
            {t.role === "user" ? (
              <p className="whitespace-pre-wrap text-sm text-text">{t.content}</p>
            ) : t.error ? (
              <p className="text-sm text-status-warning">{t.content}</p>
            ) : t.content ? (
              <CompactMarkdown source={t.content} />
            ) : (
              <p className="text-sm text-text-mute animate-pulse">Thinking…</p>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>

      <div className="border-t border-border p-3">
        {highlight && (
          <div className="mb-2 rounded-md border border-accent/40 bg-accent/5 p-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[12px] italic text-text-dim line-clamp-4">{highlight.text}</p>
              <button type="button" onClick={clearHighlight} aria-label="Remove highlighted text" className="text-text-mute hover:text-text">
                <X size={14} aria-hidden="true" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK.map((q) => (
                <button key={q} type="button" disabled={busy} onClick={() => ask(q)} className="rounded-full border border-border px-2.5 py-0.5 text-[12px] text-text-dim hover:border-accent/60 hover:text-text disabled:opacity-50">
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex items-end gap-2"
        >
          <textarea
            ref={box}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                ask(input);
              }
            }}
            rows={2}
            maxLength={8000}
            placeholder={highlight ? "Ask about the highlighted text…" : "Ask a technical question…"}
            aria-label="Question"
            className="min-h-[44px] flex-1 resize-none rounded-md border border-border bg-base px-3 py-2 text-sm text-text placeholder:text-text-mute focus:border-accent/60 focus:outline-none"
          />
          {busy ? (
            <button type="button" onClick={() => abort.current?.abort()} aria-label="Stop" className="rounded-md border border-border p-2.5 text-text-dim hover:text-text">
              <Square size={16} aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" disabled={!input.trim()} aria-label="Send" className="rounded-md bg-accent p-2.5 text-surface hover:bg-accent-strong disabled:opacity-40">
              <Send size={16} aria-hidden="true" />
            </button>
          )}
        </form>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-text-mute">
          <span>Enter to send, Shift and Enter for a new line</span>
          {turns.length > 0 && !busy && (
            <button type="button" onClick={() => setTurns([])} className="inline-flex items-center gap-1 hover:text-text">
              <RotateCcw size={11} aria-hidden="true" /> New conversation
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
