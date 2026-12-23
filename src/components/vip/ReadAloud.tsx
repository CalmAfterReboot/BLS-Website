"use client";

import { useEffect, useState, useSyncExternalStore, type MouseEvent } from "react";
import { Pause, Play, SkipBack, SkipForward, Square, Volume2 } from "lucide-react";
import * as speech from "./readAloud";

// A play button beside each heading, and one small player while reading.
// Hidden entirely where the browser has no speech.

function useSpeech() {
  return useSyncExternalStore(speech.subscribe, speech.getState, speech.getServerState);
}

function useSupported() {
  const [ok, setOk] = useState(false);
  useEffect(() => setOk(speech.supported()), []);
  return ok;
}

export function ReadAloudButton({ title, whole }: { title: string; whole?: boolean }) {
  const ok = useSupported();
  if (!ok) return null;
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

const RATES = [0.8, 1, 1.25, 1.5, 1.75];

export function ReadAloudBar() {
  const s = useSpeech();
  const [list, setList] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (!speech.supported()) return;
    speech.loadPrefs();
    const load = () => setList(speech.voices());
    load();
    if (!("speechSynthesis" in window)) return () => speech.stop();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      speechSynthesis.removeEventListener("voiceschanged", load);
      speech.stop();
    };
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
  const current = list.find((v) => v.voiceURI === s.voice) ?? list[0];

  return (
    <div
      role="region"
      aria-label="Read aloud"
      data-read-skip
      className="fixed bottom-20 left-1/2 z-40 flex w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 items-center gap-1 rounded-lg border border-border bg-surface px-2 py-1.5 text-sm shadow-xl xl:bottom-6"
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
        value={s.voice.startsWith("kokoro:") ? s.voice : (current?.voiceURI ?? "")}
        onChange={(e) => speech.setVoice(e.target.value)}
        className="hidden h-8 max-w-[12rem] truncate rounded-md border border-border bg-surface-2 px-1.5 text-xs text-text sm:block"
      >
        <optgroup label="Natural (runs in this browser)">
          {speech.NATURAL.map((v) => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </optgroup>
        {list.length > 0 && (
          <optgroup label="Browser voices (instant, robotic)">
            {list.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name.replace(/^Microsoft /, "").replace(/ Online \(Natural\)/, " (natural)")} · {v.lang}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}
