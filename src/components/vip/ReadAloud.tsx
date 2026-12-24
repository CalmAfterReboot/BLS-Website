"use client";

import { useEffect, useRef, useSyncExternalStore, type MouseEvent } from "react";
import { Pause, Play, SkipBack, SkipForward, Square, Volume2, X } from "lucide-react";
import * as speech from "./readAloud";

// A play button beside each heading, and one small player while reading.

function useSpeech() {
  return useSyncExternalStore(speech.subscribe, speech.getState, speech.getServerState);
}

export function ReadAloudButton({ title, whole }: { title: string; whole?: boolean }) {
  const label = whole ? "Read the whole page aloud" : `Read the section “${title}” aloud`;
  const start = (e: MouseEvent<HTMLButtonElement>) => {
    const heading = e.currentTarget.closest("h1, h2, h3, h4");
    if (heading instanceof HTMLElement) speech.play(title, speech.sectionBlocks(heading));
  };
  return (
    <button
      type="button"
      onClick={start}
      aria-label={label}
      title={label}
      data-read-skip
      className="ml-2 inline-flex h-7 w-7 translate-y-[-2px] items-center justify-center rounded-md align-middle text-text-mute opacity-60 transition hover:bg-surface-2 hover:text-accent hover:opacity-100 focus-visible:opacity-100 group-hover/heading:opacity-100"
    >
      <Volume2 size={15} aria-hidden="true" />
    </button>
  );
}

// Reads the whole page from the top, including pages with no top heading.
export function ReadPageButton() {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      const page = button.current?.closest("[data-markdown]");
      if (page instanceof HTMLElement) void speech.warm(page);
    }, 1500);
    return () => clearTimeout(t);
  }, []);
  return (
    <button
      ref={button}
      type="button"
      data-read-skip
      onClick={(e) => {
        const page = e.currentTarget.closest("[data-markdown]");
        if (page instanceof HTMLElement) speech.play("Walkthrough", speech.pageBlocks(page));
      }}
      className="mb-4 inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm text-text-dim transition-colors hover:border-text-mute hover:text-text"
    >
      <Play size={14} aria-hidden="true" /> Walk me through this page
    </button>
  );
}

const RATES = [0.8, 1, 1.25, 1.5, 1.75];

export function ReadAloudBar({ voices = speech.NATURAL }: { voices?: readonly { id: string; name: string }[] }) {
  const s = useSpeech();

  useEffect(() => {
    speech.loadPrefs();
    return () => speech.stop();
  }, []);

  useEffect(() => {
    if (s.status === "idle") return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") speech.stop();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [s.status]);

  if (s.status === "idle") return null;

  const btn = "inline-flex h-8 w-8 items-center justify-center rounded-md text-text-dim hover:bg-surface-2 hover:text-text";

  const frame = "fixed bottom-20 left-1/2 z-40 flex w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm shadow-xl xl:bottom-6";

  if (s.status === "failed") {
    return (
      <div role="alert" aria-label="Read aloud" data-read-skip className={frame}>
        <p className="mx-2 min-w-0 flex-1 text-text-dim">{s.note}</p>
        <button type="button" className={btn} onClick={speech.stop} aria-label="Close" title="Close (Escape)">
          <X size={15} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Read aloud"
      data-read-skip
      className={frame}
    >
      <button type="button" className={btn} onClick={() => speech.jump(-1)} aria-label="Previous paragraph" title="Previous paragraph">
        <SkipBack size={15} aria-hidden="true" />
      </button>
      {s.status === "playing" ? (
        <button type="button" className={btn} onClick={speech.pause} aria-label="Pause" title="Pause">
          <Pause size={16} aria-hidden="true" />
        </button>
      ) : (
        <button type="button" className={btn} onClick={speech.resume} aria-label="Resume" title="Resume">
          <Play size={16} aria-hidden="true" />
        </button>
      )}
      <button type="button" className={btn} onClick={() => speech.jump(1)} aria-label="Next paragraph" title="Next paragraph">
        <SkipForward size={15} aria-hidden="true" />
      </button>
      <button type="button" className={btn} onClick={speech.stop} aria-label="Stop reading (Escape)" title="Stop reading (Escape)">
        <Square size={14} aria-hidden="true" />
      </button>

      <div className="mx-2 min-w-0 flex-1" aria-live="polite">
        <p className="truncate text-text">{s.title}</p>
        <p className="font-mono text-[11px] text-text-mute">
          {s.index + 1} of {s.total}
          {s.status === "paused" && " · paused"}
        </p>
        {s.note && <p className="truncate text-[11px] text-text-dim" title={s.note}>{s.note}</p>}
      </div>

      <label className="sr-only" htmlFor="read-aloud-rate">Speed</label>
      <select
        id="read-aloud-rate"
        value={s.rate}
        onChange={(e) => speech.setRate(Number(e.target.value))}
        className="h-8 rounded-md border border-border bg-surface-2 px-1.5 text-xs text-text"
      >
        {RATES.map((r) => (
          <option key={r} value={r}>{r}×</option>
        ))}
      </select>
      <label className="sr-only" htmlFor="read-aloud-voice">Voice</label>
      <select
        id="read-aloud-voice"
        value={s.voice}
        onChange={(e) => speech.setVoice(e.target.value)}
        className="hidden h-8 max-w-[11rem] truncate rounded-md border border-border bg-surface-2 px-1.5 text-xs text-text sm:block"
      >
        {voices.map((v) => (
          <option key={v.id} value={v.id}>{v.name}</option>
        ))}
      </select>
    </div>
  );
}
