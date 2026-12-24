"use client";

import type { Step } from "./codeKey";
import { clipKey } from "../../lib/vip/content/clips";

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
// The voices with lesson audio made ahead of time; public pages offer only these.
export const RECORDED = NATURAL.filter((n) => n.id === "kokoro:bf_isabella" || n.id === "kokoro:bm_george");
const DEFAULT_VOICE: string = "kokoro:bf_isabella";
const MODEL_URL = "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/onnx/model_quantized.onnx";

const PREFS = "bls-read-aloud";
const SKIP = "[data-read-skip]";

let state: ReadState = { status: "idle", title: "", index: 0, total: 0, rate: 1, voice: DEFAULT_VOICE, note: "" };
let queue: Block[] = [];
let run = 0;
// Public pages play stored clips only: a visitor never downloads the voice model.
let recorded = false;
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
function spoken(el: Element, layout = false): string {
  let out = "";
  const walk = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) out += n.textContent ?? "";
    else if (n instanceof Element && !n.matches(SKIP) && n.tagName !== "BUTTON") {
      if (n.matches("[data-code]")) return void (out += ` ${explainCode(n)}`);
      if (n.tagName === "IMG") {
        const alt = n.getAttribute("alt");
        return void (out += alt ? ` Picture: ${alt}. ` : "");
      }
      if (n.tagName === "TABLE") return void (out += ` ${summariseTable(n)}`);
      if (n.tagName === "LI" || n.tagName === "BR") out += " ";
      // Public pages space words apart with layout rather than with spaces.
      const apart = layout && n !== el && setApart(n);
      if (apart) out += " ";
      n.childNodes.forEach(walk);
      if (apart) out += " ";
      if (n.tagName === "LI") out += ". ";
    }
  };
  walk(el);
  return out.replace(/\s+/g, " ").replace(/\.\s*\./g, ".").trim();
}

function setApart(el: Element) {
  const s = getComputedStyle(el);
  return s.display !== "inline" || parseFloat(s.marginLeft) > 0 || parseFloat(s.marginRight) > 0;
}

function blocksFor(el: Element, layout = false): Block[] {
  if (!(el instanceof HTMLElement) || el.matches(SKIP) || el.tagName === "BUTTON") return [];
  const walk = el.matches("[data-code]") ? walkCode(el) : null;
  if (walk) return walk;
  const said = spoken(el, layout);
  const text = layout ? said.replace(/\s+([.,;:!?])/g, "$1") : said;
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

// A public page is nested layout, so it is read by its headings, paragraphs and
// list items, in order, leaving out anything hidden.
export function publicBlocks(main: HTMLElement): Block[] {
  const wanted = "h1, h2, h3, h4, p, li, figcaption, blockquote";
  return Array.from(main.querySelectorAll<HTMLElement>(wanted))
    .filter((el) => !el.parentElement?.closest(wanted) && !el.closest(`${SKIP}, nav, form, button, [aria-hidden="true"]`) && el.getClientRects().length > 0)
    .flatMap((el) => blocksFor(el, true));
}

export function pageBlocks(page: HTMLElement): Block[] {
  return Array.from(page.children).flatMap((el) => blocksFor(el));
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

// Sentences are made one at a time, and this page decides the order, so the one
// being waited for is always next and a change of voice only has to wait for
// the sentence already being made.
type Sound = { audio: Float32Array; rate: number };
type Job = { key: string; text: string; voice: string; speed: number; done: boolean; sound: Promise<Sound>; ok: (s: Sound) => void; fail: () => void };
const made = new Map<string, Job>();
let wanted: Job[] = [];
let flight: (Job & { id: number }) | null = null;
const AHEAD = 30;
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
  if (flight) watchdog = setTimeout(stalled, oneThread ? 120_000 : 40_000);
}

function drop(job: Job) {
  if (made.get(job.key) === job) made.delete(job.key);
  job.fail();
}

function dropWorker() {
  clearTimeout(watchdog);
  worker?.terminate();
  worker = null;
  loading = {};
  wanted = [];
  flight = null;
  [...made.values()].filter((j) => !j.done).forEach(drop);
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
    } else if (m.type === "audio" && flight && m.id === flight.id) {
      flight.done = true;
      flight.ok({ audio: m.audio!, rate: m.rate! });
      flight = null;
      pump();
      try {
        // Remember only what has been shown to work.
        if (oneThread) localStorage.setItem(ONE_THREAD, "1");
      } catch {
        /* private mode */
      }
    } else if (m.type === "error") {
      if (flight) drop(flight);
      flight = null;
      pump();
    }
  };
  worker.onerror = (e) => {
    console.error("voice worker", e.message);
    dropWorker();
  };
  if (oneThread) worker.postMessage({ type: "one-thread" });
  return worker;
}

function jobFor(text: string): Job {
  const voice = state.voice.slice("kokoro:".length);
  const speed = state.rate;
  const key = `${voice}|${speed}|${text}`;
  const hit = made.get(key);
  if (hit) return hit;
  let ok!: Job["ok"];
  let fail!: Job["fail"];
  const sound = new Promise<Sound>((resolve, reject) => {
    ok = resolve;
    fail = () => reject(new Error("voice"));
  });
  sound.catch(() => undefined);
  const job: Job = { key, text, voice, speed, done: false, sound, ok, fail };
  made.set(key, job);
  // Forget the oldest finished sentences; audio takes memory.
  for (const [k, j] of made) {
    if (made.size <= 120) break;
    if (j.done) made.delete(k);
  }
  return job;
}

function pump() {
  if (flight) return watch();
  const next = wanted.find((j) => !j.done && made.get(j.key) === j);
  if (!next) return clearTimeout(watchdog);
  const id = ++ids;
  flight = Object.assign(next, { id });
  getWorker().postMessage({ type: "speak", id, text: next.text, voice: next.voice, speed: next.speed });
  watch();
}

// Say which sentences are needed, most urgent first. Others still waiting are dropped.
function want(texts: string[]): Job[] {
  const jobs = texts.map(jobFor);
  const keep = new Set<Job>(jobs);
  [...made.values()].filter((j) => !j.done && j !== flight && !keep.has(j)).forEach(drop);
  wanted = jobs;
  pump();
  return jobs;
}

// Make the first sentences of a page before play is pressed, but only when the
// voice is already stored here: opening a page never starts a download.
export async function warm(page: HTMLElement) {
  if (!supported() || state.status !== "idle") return;
  let stored = false;
  try {
    stored = !!(await (await caches.open("transformers-cache")).match(MODEL_URL));
  } catch {
    /* no cache: only clips can be fetched ahead */
  }
  if (state.status !== "idle" || !page.isConnected) return;
  const first = pageBlocks(page).flatMap((b) => pieces(b.text)).slice(0, FETCH);
  const found = await Promise.all(first.map(clipFor));
  if (stored && state.status === "idle") want(first.filter((_, i) => !found[i]));
}

// ---- pre-made clips ----------------------------------------------------------

// The address of the clip for a sentence, or null when there is none.
const clips = new Map<string, Promise<string | null>>();
let element: HTMLAudioElement | null = null;
let endClip: (() => void) | null = null;

function clipFor(text: string): Promise<string | null> {
  const voice = state.voice.slice("kokoro:".length);
  const id = `${recorded}|${voice}|${text}`;
  let hit = clips.get(id);
  if (!hit) {
    hit = clipKey(voice, text)
      .then((key) => fetch(recorded ? `/read-aloud/${key.slice(0, 2)}/${key}.mp3` : `/api/vip/audio?key=${key}`))
      // The type is set here because the public clips are served without one.
      .then(async (res) => (res.ok ? URL.createObjectURL(new Blob([await res.arrayBuffer()], { type: "audio/mpeg" })) : null))
      .catch(() => null);
    clips.set(id, hit);
    for (const [old, url] of clips) {
      if (clips.size <= 120) break;
      clips.delete(old);
      void url.then((u) => u && URL.revokeObjectURL(u));
    }
  }
  return hit;
}

// Speed is changed by the player, which keeps the pitch.
function playClip(url: string): Promise<boolean> {
  return new Promise((done) => {
    element ??= new Audio();
    const finish = (ok: boolean) => {
      endClip = null;
      element!.onended = element!.onerror = null;
      done(ok);
    };
    endClip = () => finish(true);
    element.onended = () => finish(true);
    element.onerror = () => finish(false);
    element.src = url;
    element.playbackRate = state.rate;
    if (state.status !== "paused") element.play().catch(() => finish(false));
  });
}

// How far ahead clips are fetched.
const FETCH = 6;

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
  // scripts/make-lesson-audio.mjs listens for this to learn what to record.
  if (recorded) for (const p of plan) document.dispatchEvent(new CustomEvent("read-aloud-sentence", { detail: p.text }));
  let heard = false;
  for (let k = 0; k < plan.length; k++) {
    if (token !== run) return;
    const { block, text } = plan[k];
    if (block !== state.index || k === 0) {
      set({ index: block, status: state.status === "paused" ? "paused" : "playing" });
      mark(block);
    }
    const soon = plan.slice(k, k + FETCH).map((p) => p.text);
    const found = await Promise.all(soon.map(clipFor));
    if (token !== run) return;
    const url = found[0];
    if (url) {
      // Have the browser voice make only what has no clip.
      if (!recorded) want(soon.filter((_, i) => !found[i]));
      if (state.note) set({ note: "" });
      const played = await playClip(url);
      heard ||= played;
      if (played) continue;
      if (token !== run) return;
    }
    // Public pages skip a sentence that has no clip yet, such as one just edited.
    if (recorded) continue;
    let audio;
    // This sentence first, then as far ahead as is worth holding.
    const missing = plan.slice(k + FETCH, k + AHEAD).map((p) => p.text);
    if (!worker) set({ note: "Loading the voice…" });
    const [job] = want([text, ...soon.slice(1).filter((_, i) => !found[i + 1]), ...(found.some(Boolean) ? [] : missing)]);
    const slow = job.done ? undefined : setTimeout(() => token === run && !state.note && set({ note: "Preparing the next part…" }), 1500);
    try {
      audio = await job.sound;
    } catch (err) {
      if (token !== run) return;
      console.error("voice", err);
      return fail("The voice could not start. Check the connection and press a speaker button to try again.");
    } finally {
      clearTimeout(slow);
    }
    if (token !== run) return;
    if (/^(Downloading|Loading|Preparing|Still|Switching)/.test(state.note)) set({ note: "" });
    await playBuffer(audio);
  }
  if (token !== run) return;
  if (recorded && !heard && from === 0) return fail("There is no audio for this page yet.");
  stop();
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
  want([]);
  element?.pause();
  endClip?.();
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

export function play(title: string, blocks: Block[], from = 0, recordedOnly = false) {
  if (!blocks.length) return;
  recorded = recordedOnly;
  if (!recorded && !supported()) return set({ status: "failed", title, note: "This browser cannot run the voice. A current Brave, Chrome, Edge or Firefox can." });
  run += 1;
  halt();
  // Created inside the click, so the browser lets it make sound.
  if (!recorded) {
    ctx ??= new AudioContext();
    void ctx.resume();
  } else {
    // Public pages offer only the recorded voices.
    if (!RECORDED.some((v) => v.id === state.voice)) set({ voice: DEFAULT_VOICE });
    element ??= new Audio();
  }
  set({ note: "" });
  queue = blocks;
  set({ title, total: blocks.length, status: "playing" });
  speakBlock(from, run);
}

export function pause() {
  if (state.status !== "playing") return;
  void ctx?.suspend();
  element?.pause();
  set({ status: "paused" });
}

export function resume() {
  if (state.status !== "paused") return;
  void ctx?.resume();
  if (endClip) void element?.play();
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
  // A clip just plays faster or slower; live speech has to be made again.
  if (endClip && element) element.playbackRate = rate;
  else jump(0);
}

export function setVoice(voice: string) {
  if (!known(voice)) return;
  set({ voice });
  savePrefs();
  jump(0);
  if (state.status === "playing") set({ note: "Switching voice…" });
}
