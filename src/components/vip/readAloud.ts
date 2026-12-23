"use client";

import type { Step } from "./codeKey";

// Read aloud with the open Kokoro speech model, run in a worker in this
// browser (voice.worker.ts). It needs no key, does not touch the assistant's
// allowance, and the text never leaves the browser. The model (about 90 MB) is
// downloaded once and cached. The browser's own system voices are not used:
// they sound robotic.
// A section is a heading and everything after it up to the next heading of the
// same or a higher level. Code blocks and tables are not read word for word:
// the listener hears a short note instead and can look at the page for them.

export type Block = { el: HTMLElement; text: string; also?: Element[] };

export type ReadState = {
  status: "idle" | "playing" | "paused" | "failed";
  title: string;
  index: number;
  total: number;
  rate: number;
  voice: string;
  note: string;
};

// Natural voices worth listening to (from the model's own quality grades).
export const NATURAL = [
  { id: "kokoro:bf_emma", name: "Emma (British)" },
  { id: "kokoro:bm_george", name: "George (British)" },
  { id: "kokoro:bm_fable", name: "Fable (British)" },
  { id: "kokoro:bf_isabella", name: "Isabella (British)" },
  { id: "kokoro:af_heart", name: "Heart (American)" },
  { id: "kokoro:af_bella", name: "Bella (American)" },
] as const;
const DEFAULT_VOICE = NATURAL[0].id;

const PREFS = "bls-read-aloud";
const SKIP = "[data-read-skip]";

let state: ReadState = { status: "idle", title: "", index: 0, total: 0, rate: 1, voice: DEFAULT_VOICE, note: "" };
let queue: Block[] = [];
let run = 0;
const listeners = new Set<() => void>();

function set(patch: Partial<ReadState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const getState = () => state;
const idle: ReadState = { status: "idle", title: "", index: 0, total: 0, rate: 1, voice: DEFAULT_VOICE, note: "" };
export const getServerState = () => idle;

export const supported = () => typeof window !== "undefined" && typeof WebAssembly === "object" && typeof Worker === "function" && typeof AudioContext === "function";
const known = (v: unknown): v is string => typeof v === "string" && NATURAL.some((n) => n.id === v);

export function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) ?? "{}") as { rate?: number; voice?: string };
    set({ rate: typeof p.rate === "number" && p.rate >= 0.5 && p.rate <= 2 ? p.rate : 1, voice: known(p.voice) ? p.voice : DEFAULT_VOICE });
  } catch {
    /* keep defaults */
  }
}

function savePrefs() {
  try {
    localStorage.setItem(PREFS, JSON.stringify({ rate: state.rate, voice: state.voice }));
  } catch {
    /* private mode */
  }
}

const level = (el: Element) => (/^H[1-6]$/.test(el.tagName) ? Number(el.tagName[1]) : 0);

function codeKind(el: Element) {
  const lang = el.getAttribute("data-lang") ?? "";
  const lines = (el.querySelector("pre")?.textContent ?? "").trim().split("\n").length;
  return `${lang && lang !== "text" ? `${lang} code` : "code"} example, ${lines} ${lines === 1 ? "line" : "lines"}`;
}

function stepsOf(el: Element): Step[] | null {
  try {
    const steps = JSON.parse(el.getAttribute("data-steps") ?? "null") as Step[] | null;
    return steps?.length ? steps : null;
  } catch {
    return null;
  }
}

// A code block with a written walkthrough is read step by step, highlighting
// the lines being explained.
function walkCode(el: HTMLElement): Block[] | null {
  const steps = stepsOf(el);
  if (!steps) return null;
  const lines = Array.from(el.querySelectorAll<HTMLElement>("[data-line]"));
  const out: Block[] = [{ el, text: `Here is a ${codeKind(el)}.` }];
  for (const [from, to, say] of steps) {
    const [first, ...also] = lines.slice(from - 1, to);
    out.push(first ? { el: first, also, text: say } : { el, text: say });
  }
  return out;
}

// A code block is not read symbol by symbol. The listener hears its written
// explanation, or failing that the notes written inside the code.
function explainCode(el: Element): string {
  const lang = el.getAttribute("data-lang") ?? "";
  const code = (el.querySelector("pre")?.textContent ?? "").trim();
  const kind = codeKind(el);
  const steps = stepsOf(el);
  if (steps) return `In this ${kind}. ${steps.map((s) => s[2]).join(" ")} `;
  const written = el.getAttribute("data-explain");
  if (written) return `In this ${kind}. ${written} `;
  const notes = lang === "markdown" ? [] : [...code.matchAll(/^\s*(?:#(?!!)|\/\/)\s*(.+)$/gm)].map((m) => m[1].replace(/[#=*-]{3,}/g, "").trim()).filter(Boolean);
  return `There is a ${kind}, on the page. ${notes.length ? `Its notes say: ${notes.slice(0, 8).join(". ")}.` : ""} `;
}

function summariseTable(el: Element): string {
  const rows = el.querySelectorAll("tbody tr").length;
  const heads = Array.from(el.querySelectorAll("thead th")).map((th) => th.textContent?.trim()).filter(Boolean);
  return `A table with ${rows} ${rows === 1 ? "row" : "rows"}${heads.length ? `, with columns ${heads.join(", ")}` : ""}, is on the page. `;
}

// Visible text of an element, leaving out buttons and anything marked to skip.
function spoken(el: Element): string {
  let out = "";
  const walk = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) out += n.textContent ?? "";
    else if (n instanceof Element && !n.matches(SKIP) && n.tagName !== "BUTTON") {
      if (n.matches("[data-code]")) return void (out += ` ${explainCode(n)}`);
      if (n.tagName === "TABLE") return void (out += ` ${summariseTable(n)}`);
      if (n.tagName === "LI" || n.tagName === "BR") out += " ";
      n.childNodes.forEach(walk);
      if (n.tagName === "LI") out += ". ";
    }
  };
  walk(el);
  return out.replace(/\s+/g, " ").replace(/\.\s*\./g, ".").trim();
}

function blocksFor(el: Element): Block[] {
  if (!(el instanceof HTMLElement) || el.matches(SKIP) || el.tagName === "BUTTON") return [];
  const walk = el.matches("[data-code]") ? walkCode(el) : null;
  if (walk) return walk;
  const text = spoken(el);
  return text ? [{ el, text }] : [];
}

// The blocks of a section, starting at its heading. A top-level heading reads
// the whole page.
export function sectionBlocks(heading: HTMLElement): Block[] {
  const lvl = level(heading);
  const blocks: Block[] = [{ el: heading, text: spoken(heading) }];
  for (let el = heading.nextElementSibling; el; el = el.nextElementSibling) {
    const l = level(el);
    if (l && lvl > 1 && l <= lvl) break;
    blocks.push(...blocksFor(el));
  }
  return blocks;
}

export function pageBlocks(page: HTMLElement): Block[] {
  return Array.from(page.children).flatMap(blocksFor);
}

// Text the reader highlighted, read as it stands.
export function selectionBlocks(el: HTMLElement, text: string): Block[] {
  const clean = text.replace(/([^.!?:;\s])[ \t]*\n+/g, "$1.\n").replace(/\s+/g, " ").trim();
  return clean ? [{ el, text: clean }] : [];
}

// Short pieces: the voice starts sooner on a short first sentence, and the
// next pieces are made while the current one plays.
function pieces(text: string): string[] {
  const parts = text.match(/[^.!?;:]+[.!?;:]*\s*/g) ?? [text];
  const out: string[] = [];
  for (const p of parts) {
    const last = out.length - 1;
    if (last >= 0 && out[last].length + p.length < 180) out[last] += p;
    else out.push(p);
  }
  return out.map((s) => s.trim()).filter(Boolean);
}

const MARK = "read-aloud-current";

function mark(i: number) {
  document.querySelectorAll(`.${MARK}`).forEach((n) => n.classList.remove(MARK));
  const b = queue[i];
  if (!b) return;
  for (const el of [b.el, ...(b.also ?? [])]) el.classList.add(MARK);
  const r = b.el.getBoundingClientRect();
  if (r.top < 80 || r.bottom > window.innerHeight - 80) b.el.scrollIntoView({ block: "center", behavior: "smooth" });
}

// ---- natural voice ---------------------------------------------------------

let worker: Worker | null = null;
let ctx: AudioContext | null = null;
let source: AudioBufferSourceNode | null = null;
let ids = 0;
const waiting = new Map<number, { ok: (a: { audio: Float32Array; rate: number }) => void; fail: () => void }>();
const made = new Map<string, Promise<{ audio: Float32Array; rate: number }>>();
let loading: Record<string, [number, number]> = {};

// The speech runtime normally uses several processor threads. On some machines
// that never finishes starting and reports no error, so a silent worker is
// replaced by one that uses a single thread: slower, but it starts.
const ONE_THREAD = "bls-voice-one-thread";
let oneThread = false;
let saved = false; // the model is already stored in this browser
let stage = "loading the voice";
let watchdog: ReturnType<typeof setTimeout> | undefined;

// Armed while sentences are awaited; every message from the worker restarts it.
function watch() {
  clearTimeout(watchdog);
  if (waiting.size) watchdog = setTimeout(stalled, oneThread ? 120_000 : 40_000);
}

function dropWorker() {
  clearTimeout(watchdog);
  worker?.terminate();
  worker = null;
  loading = {};
  made.clear();
  const lost = [...waiting.values()];
  waiting.clear();
  lost.forEach((w) => w.fail());
}

function stalled() {
  const where = stage;
  console.error("voice stalled while", where, oneThread ? "(one thread)" : "");
  if (oneThread) {
    dropWorker();
    return fail(`The voice stopped while ${where}. Refresh the page and press a speaker button to try again.`);
  }
  oneThread = true;
  const at = state.index;
  run += 1;
  dropWorker();
  set({ note: "Still starting. Trying a slower, simpler way…" });
  speakBlock(at, run);
}

function getWorker(): Worker {
  if (worker) return worker;
  try {
    oneThread ||= localStorage.getItem(ONE_THREAD) === "1";
  } catch {
    /* private mode */
  }
  stage = "loading the voice";
  saved = false;
  worker = new Worker(new URL("./voice.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent) => {
    const m = e.data as { type: string; id?: number; audio?: Float32Array; rate?: number; file?: string; loaded?: number; total?: number; done?: boolean; saved?: boolean };
    watchdog && watch();
    if (m.type === "source") {
      saved = !!m.saved;
      stage = saved ? "loading the saved voice" : "downloading the voice";
      if (/^Loading/.test(state.note)) set({ note: saved ? "Loading the saved voice…" : "Downloading the voice, once only…" });
    } else if (m.type === "loaded") {
      stage = "making the first sentence";
      if (/^(Downloading|Loading|Still)/.test(state.note)) set({ note: "Preparing the voice…" });
    } else if (m.type === "progress" && m.file) {
      const prev = loading[m.file];
      loading[m.file] = m.done ? [prev?.[1] ?? 0, prev?.[1] ?? 0] : [m.loaded ?? 0, m.total ?? 0];
      const [got, all] = Object.values(loading).reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
      if (all > 5e6 && got >= all * 0.99) {
        stage = "starting the speech engine";
        set({ note: "Preparing the voice…" });
      } else if (all > 5e6 && !saved) set({ note: `Downloading the voice: ${Math.round(got / 1e6)} of ${Math.round(all / 1e6)} MB, once only` });
    } else if (m.type === "audio" && m.id !== undefined) {
      waiting.get(m.id)?.ok({ audio: m.audio!, rate: m.rate! });
      waiting.delete(m.id);
      watch();
      try {
        // Remember only what has been shown to work.
        if (oneThread) localStorage.setItem(ONE_THREAD, "1");
      } catch {
        /* private mode */
      }
    } else if (m.type === "error") {
      const ids = m.id !== undefined && m.id >= 0 ? [m.id] : [...waiting.keys()];
      ids.forEach((id) => {
        waiting.get(id)?.fail();
        waiting.delete(id);
      });
    }
  };
  worker.onerror = (e) => {
    console.error("voice worker", e.message);
    waiting.forEach((w) => w.fail());
    waiting.clear();
  };
  if (oneThread) worker.postMessage({ type: "one-thread" });
  return worker;
}

function synth(text: string): Promise<{ audio: Float32Array; rate: number }> {
  const voice = state.voice.slice("kokoro:".length);
  const key = `${voice}|${state.rate}|${text}`;
  const hit = made.get(key);
  if (hit) return hit;
  const id = ++ids;
  const p = new Promise<{ audio: Float32Array; rate: number }>((ok, fail) => {
    waiting.set(id, { ok, fail: () => fail(new Error("voice")) });
    getWorker().postMessage({ type: "speak", id, text, voice, speed: state.rate });
    watch();
  });
  made.set(key, p);
  if (made.size > 40) made.delete(made.keys().next().value as string);
  p.catch(() => made.delete(key));
  return p;
}

function playBuffer(a: { audio: Float32Array; rate: number }): Promise<void> {
  return new Promise((done) => {
    if (!ctx) return done();
    const buf = ctx.createBuffer(1, a.audio.length, a.rate);
    buf.copyToChannel(new Float32Array(a.audio), 0);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.onended = () => {
      if (source === src) source = null;
      done();
    };
    source = src;
    src.start();
  });
}

async function readNatural(from: number, token: number) {
  // Every piece of the rest of the queue, so the next one can be made while
  // the current one plays.
  const plan: { block: number; text: string }[] = [];
  for (let b = from; b < queue.length; b++) for (const text of pieces(queue[b].text)) plan.push({ block: b, text });
  for (let k = 0; k < plan.length; k++) {
    if (token !== run) return;
    const { block, text } = plan[k];
    if (block !== state.index || k === 0) {
      set({ index: block, status: state.status === "paused" ? "paused" : "playing" });
      mark(block);
    }
    let audio;
    try {
      // Ask for the next few sentences now, so they are ready in time.
      for (const next of plan.slice(k + 1, k + 4)) void synth(next.text).catch(() => undefined);
      audio = await synth(text);
    } catch (err) {
      if (token !== run) return;
      console.error("voice", err);
      return fail("The voice could not start. Check the connection and press a speaker button to try again.");
    }
    if (token !== run) return;
    if (/^(Downloading|Loading|Preparing|Still)/.test(state.note)) set({ note: "" });
    await playBuffer(audio);
  }
  if (token === run) stop();
}

// ---- controls --------------------------------------------------------------

function fail(note: string) {
  run += 1;
  halt();
  mark(-1);
  queue = [];
  set({ status: "failed", note });
}

function speakBlock(i: number, token: number) {
  if (token !== run) return;
  if (i >= queue.length) return stop();
  void readNatural(i, token);
}

function halt() {
  if (worker && waiting.size) {
    // Drop sentences asked for by the reading that just ended.
    worker.postMessage({ type: "cancel", upTo: ids });
    waiting.forEach((w) => w.fail());
    waiting.clear();
    made.clear();
    clearTimeout(watchdog);
  }
  if (source) {
    const s = source;
    source = null;
    try {
      s.stop();
    } catch {
      /* already stopped */
    }
  }
}

export function play(title: string, blocks: Block[], from = 0) {
  if (!blocks.length) return;
  if (!supported()) return set({ status: "failed", title, note: "This browser cannot run the voice. A current Brave, Chrome, Edge or Firefox can." });
  run += 1;
  halt();
  // Created inside the click, so the browser lets it make sound.
  ctx ??= new AudioContext();
  void ctx.resume();
  set({ note: worker ? "" : "Loading the voice…" });
  queue = blocks;
  set({ title, total: blocks.length, status: "playing" });
  speakBlock(from, run);
}

export function pause() {
  if (state.status !== "playing") return;
  void ctx?.suspend();
  set({ status: "paused" });
}

export function resume() {
  if (state.status !== "paused") return;
  void ctx?.resume();
  set({ status: "playing" });
}

export function stop() {
  run += 1;
  halt();
  mark(-1);
  queue = [];
  set({ status: "idle", title: "", index: 0, total: 0, note: "" });
}

// Move by whole blocks; also how a new speed or voice takes effect.
export function jump(delta: number) {
  if (state.status === "idle" || state.status === "failed") return;
  const to = Math.min(Math.max(state.index + delta, 0), queue.length - 1);
  run += 1;
  halt();
  void ctx?.resume();
  set({ status: "playing" });
  speakBlock(to, run);
}

export function setRate(rate: number) {
  set({ rate });
  savePrefs();
  jump(0);
}

export function setVoice(voice: string) {
  if (!known(voice)) return;
  set({ voice });
  savePrefs();
  jump(0);
}
