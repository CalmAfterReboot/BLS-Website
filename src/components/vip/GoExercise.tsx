"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Exercise } from "@/lib/vip/content/exercise";

// The editor and Run button. Compiling and running happen in a frame on the
// runner's own address (see runner/), which cannot read this page or its
// sign-in. Only the source files go in and only text comes out.

type Result = { ok: boolean; stage: string; output: string; ms: number };
type Job = { id: number; files: { name: string; content: string }[]; sent: boolean; hello?: ReturnType<typeof setInterval> };
const PHASES: Record<string, string> = {
  downloading: "Downloading the Go compiler (about 33 MB, first time only)",
  compiling: "Compiling",
  linking: "Linking",
  testing: "Running the tests",
};

export function GoExercise({ exercise, runner }: { exercise: Exercise; runner: string }) {
  const [code, setCode] = useState(() => exercise.files.map((f) => f.code));
  const [tab, setTab] = useState(() => Math.max(0, exercise.files.findIndex((f) => f.editable)));
  const [status, setStatus] = useState("");
  const [result, setResult] = useState<Result>();
  const [loadFrame, setLoadFrame] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const pending = useRef<Job | null>(null);
  const runs = useRef(0);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.origin !== runner || e.source !== frame.current?.contentWindow) return;
      const job = pending.current;
      if (!job) return;
      if (e.data?.type === "bls-ready" && !job.sent) {
        job.sent = true;
        clearInterval(job.hello);
        frame.current?.contentWindow?.postMessage({ type: "bls-run", id: job.id, files: job.files }, runner);
      } else if (e.data?.id !== job.id) {
        return;
      } else if (e.data.type === "bls-status") {
        setStatus(PHASES[e.data.phase] ?? "Working");
      } else if (e.data.type === "bls-result") {
        pending.current = null;
        setStatus("");
        setResult({ ok: e.data.ok === true, stage: String(e.data.stage), output: String(e.data.output), ms: Number(e.data.ms) });
      }
    }
    addEventListener("message", onMessage);
    return () => {
      removeEventListener("message", onMessage);
      clearInterval(pending.current?.hello);
      pending.current = null;
    };
  }, [runner]);

  function run() {
    if (pending.current) return;
    const files = exercise.files.map((f, i) => ({ name: f.name, content: code[i] }));
    const job: Job = { id: ++runs.current, files, sent: false };
    pending.current = job;
    setResult(undefined);
    setStatus("Starting");
    setLoadFrame(true);
    let tries = 0;
    // The frame answers "ready" once it has loaded; ask until it does.
    job.hello = setInterval(() => {
      if (++tries > 100) {
        clearInterval(job.hello);
        pending.current = null;
        setStatus("");
        setResult({ ok: false, stage: "runner", output: "The runner did not answer. Copy the code and run go test in a terminal instead.", ms: 0 });
        setLoadFrame(false);
      } else frame.current?.contentWindow?.postMessage({ type: "bls-hello" }, runner);
    }, 100);
  }

  const edit = (value: string) => setCode((all) => all.map((c, i) => (i === tab ? value : c)));

  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    const box = e.currentTarget;
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      run();
    } else if (e.key === "Tab" && !e.shiftKey && exercise.files[tab].editable) {
      // Go is indented with tabs. Shift+Tab still moves away from the editor.
      e.preventDefault();
      const { selectionStart: from, selectionEnd: to, value } = box;
      edit(`${value.slice(0, from)}\t${value.slice(to)}`);
      requestAnimationFrame(() => box.setSelectionRange(from + 1, from + 1));
    }
  }

  const button = "rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text hover:border-text-mute";
  return (
    <section data-read-skip aria-labelledby="exercise-title" className="mt-12 max-w-3xl rounded-lg border border-border bg-surface p-5">
      <h2 id="exercise-title" className="text-lg font-semibold text-text">{exercise.title}</h2>
      {exercise.tasks.length > 0 && (
        <ol className="mt-3 list-decimal space-y-1 pl-6 text-sm text-text-dim">
          {exercise.tasks.map((t) => <li key={t}>{t}</li>)}
        </ol>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {exercise.files.map((f, i) => (
          <button key={f.name} type="button" aria-pressed={i === tab} onClick={() => setTab(i)} className={`rounded px-2 py-1 font-mono text-xs ${i === tab ? "bg-surface-2 text-text" : "text-text-mute hover:text-text"}`}>
            {f.name}
            {!f.editable && " (read only)"}
          </button>
        ))}
      </div>
      <textarea
        aria-label={exercise.files[tab].name}
        value={code[tab]}
        readOnly={!exercise.files[tab].editable}
        onChange={(e) => edit(e.target.value)}
        onKeyDown={onKey}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        wrap="off"
        rows={20}
        className="mt-2 w-full resize-y rounded-lg border border-border bg-surface-2 p-4 font-mono text-[13px] leading-relaxed text-text [tab-size:4]"
      />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button type="button" onClick={run} disabled={Boolean(status)} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-base hover:bg-accent-strong disabled:opacity-60">
          Run tests
        </button>
        <button type="button" onClick={() => setCode(exercise.files.map((f) => f.code))} className={button}>Reset the code</button>
        <span role="status" className="text-sm text-text-mute">
          {status || (result ? `${result.ok ? "All tests passed" : result.stage === "compile" ? "Did not compile" : "Failed"}${result.ms ? ` in ${(result.ms / 1000).toFixed(1)} seconds` : ""}` : "Control and Enter also runs")}
        </span>
      </div>
      {result && <pre className="mt-3 max-h-96 overflow-auto rounded-lg border border-border bg-surface-2 p-4 font-mono text-[12px] leading-relaxed text-text">{result.output}</pre>}
      {loadFrame && <iframe ref={frame} src={`${runner}/`} title="Go runner" sandbox="allow-scripts allow-same-origin" aria-hidden="true" tabIndex={-1} className="h-0 w-0 border-0" />}
    </section>
  );
}
