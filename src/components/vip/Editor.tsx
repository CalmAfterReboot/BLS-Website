"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Loader2, Pencil, Save, Trash2 } from "lucide-react";
import { cn } from "@/lib/cn";
import { readHref } from "@/lib/vip/content/paths";
import { splitFrontMatter } from "@/lib/vip/content/tree";
import { Markdown } from "./Markdown";

type Status = { kind: "idle" | "saving" | "saved" | "error"; text?: string };

export function Editor({ path, initial, initialSha }: { path: string; initial: string; initialSha: string | null }) {
  const router = useRouter();
  const [text, setText] = useState(initial);
  const [sha, setSha] = useState<string | null>(initialSha);
  const [saved, setSaved] = useState(initial);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const dirty = text !== saved;
  const busy = status.kind === "saving";
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const send = useCallback(
    async (method: "PUT" | "DELETE", payload: Record<string, unknown>) => {
      const res = await fetch("/api/vip/content", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path, ...payload }),
        credentials: "same-origin",
      });
      const body = (await res.json().catch(() => ({}))) as { sha?: string; error?: string };
      if (!res.ok) throw new Error(body.error ?? `Request failed (${res.status})`);
      return body;
    },
    [path]
  );

  const save = useCallback(async () => {
    if (busy || (!dirty && sha)) return;
    setStatus({ kind: "saving" });
    try {
      const body = await send("PUT", { content: text, sha, message });
      setSha(body.sha ?? null);
      setSaved(text);
      setMessage("");
      setStatus({ kind: "saved", text: "Saved to your private repo." });
      router.refresh();
    } catch (e) {
      setStatus({ kind: "error", text: e instanceof Error ? e.message : "Saving failed." });
    }
  }, [busy, dirty, sha, send, text, message, router]);

  const remove = useCallback(async () => {
    if (!sha || busy) return;
    if (!window.confirm(`Delete ${path}? It stays in the repo's Git history.`)) return;
    setStatus({ kind: "saving" });
    try {
      await send("DELETE", { sha });
      setSaved(text);
      router.push("/vip");
    } catch (e) {
      setStatus({ kind: "error", text: e instanceof Error ? e.message : "Delete failed." });
    }
  }, [sha, busy, path, send, text, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [save]);

  const { body } = splitFrontMatter(text);
  const tabBtn = (t: "write" | "preview", label: string, Icon: typeof Eye) => (
    <button
      type="button"
      role="tab"
      aria-selected={tab === t}
      onClick={() => setTab(t)}
      className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm", tab === t ? "bg-surface-2 text-text" : "text-text-dim hover:text-text")}
    >
      <Icon size={14} aria-hidden="true" /> {label}
    </button>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Editor view" className="flex gap-1 rounded-lg border border-border bg-surface p-1">
          {tabBtn("write", "Write", Pencil)}
          {tabBtn("preview", "Preview", Eye)}
        </div>
        <div className="flex items-center gap-2">
          {sha && (
            <button type="button" onClick={remove} disabled={busy} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm text-text-mute hover:text-status-blocker hover:border-status-blocker/50 disabled:opacity-50">
              <Trash2 size={14} aria-hidden="true" /> Delete
            </button>
          )}
          <button
            type="button"
            onClick={() => router.push(sha ? readHref(path) : "/vip")}
            className="rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text"
          >
            {dirty ? "Cancel" : "Done"}
          </button>
          <button
            type="button"
            onClick={save}
            disabled={busy || (!dirty && Boolean(sha))}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-base hover:bg-accent-strong disabled:opacity-50"
          >
            {busy ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Save size={14} aria-hidden="true" />}
            {sha ? "Save" : "Create page"}
          </button>
        </div>
      </div>

      <p role="status" aria-live="polite" className={cn("min-h-5 text-sm", status.kind === "error" ? "text-status-blocker" : "text-text-mute")}>
        {status.text ?? (dirty ? "Unsaved changes. Ctrl+S saves." : "No changes.")}
      </p>

      {tab === "write" ? (
        <label className="block">
          <span className="sr-only">Markdown for {path}</span>
          <textarea
            ref={area}
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck
            className="h-[65vh] w-full resize-y rounded-lg border border-border bg-surface p-4 font-mono text-[13px] leading-relaxed text-text focus:border-accent focus:outline-none"
          />
        </label>
      ) : (
        <div className="min-h-[65vh] rounded-lg border border-border bg-surface p-6">
          <Markdown source={body} path={path} />
        </div>
      )}

      <label className="block max-w-xl">
        <span className="text-sm text-text-mute">Change note (optional, saved as the commit message)</span>
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={120}
          className="mt-1 w-full rounded-md border border-border bg-surface px-3 py-1.5 text-sm text-text focus:border-accent focus:outline-none"
        />
      </label>
    </div>
  );
}
