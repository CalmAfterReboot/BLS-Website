"use client";

// Read aloud. Two engines, neither needs a key or touches the assistant's
// allowance, and the text never leaves the browser:
// - natural: the open Kokoro speech model, run in a worker in this browser
//   (voice.worker.ts). Sounds close to a person. The model (about 90 MB) is
//   downloaded once and cached.
// - browser: the system voices behind the Web Speech API. Instant but robotic;
//   used when the natural voice cannot load.
// A section is a heading and everything after it up to the next heading of the
// same or a higher level. Code blocks and tables are not read word for word:
// the listener hears a short note instead and can look at the page for them.

export type Block = { el: HTMLElement; text: string };

export type ReadState = {
  status: "idle" | "playing" | "paused";
  title: string;
  index: number;
  total: number;
  rate: number;
  voice: string;
  note: string;
};

// Natural voices worth listening to (from the model's own quality grades).
export const NATURAL = [
  { id: "kokoro:bf_emma", name: "Emma (natural, British)" },
  { id: "kokoro:bm_george", name: "George (natural, British)" },
  { id: "kokoro:bm_fable", name: "Fable (natural, British)" },
  { id: "kokoro:bf_isabella", name: "Isabella (natural, British)" },
  { id: "kokoro:af_heart", name: "Heart (natural, American)" },
  { id: "kokoro:af_bella", name: "Bella (natural, American)" },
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

const browserSpeech = () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
const naturalPossible = () => typeof window !== "undefined" && typeof WebAssembly === "object" && typeof Worker === "function" && typeof AudioContext === "function";
export const supported = () => browserSpeech() || naturalPossible();
let naturalBroken = false;
const isNatural = () => state.voice.startsWith("kokoro:") && naturalPossible() && !naturalBroken;

export function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) ?? "{}") as { rate?: number; voice?: string };
    set({ rate: typeof p.rate === "number" && p.rate >= 0.5 && p.rate <= 2 ? p.rate : 1, voice: typeof p.voice === "string" && p.voice ? p.voice : DEFAULT_VOICE });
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

// Local voices first: they work offline and Brave's fingerprinting protection
// can hide network voices. British English first, then any English.
export function voices(): SpeechSynthesisVoice[] {
  if (!browserSpeech()) return [];
  const rank = (v: SpeechSynthesisVoice) => (v.lang === "en-GB" ? 0 : v.lang.startsWith("en") ? 1 : 2) * 2 + (v.localService ? 0 : 1);
  return speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en")).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const all = voices();
  return all.find((v) => v.voiceURI === state.voice) ?? all.find((v) => v.lang === "en-GB") ?? all[0];
}

const level = (el: Element) => (/^H[1-6]$/.test(el.tagName) ? Number(el.tagName[1]) : 0);

// Visible text of an element, leaving out buttons and anything marked to skip.
function spoken(el: Element): string {
  let out = "";
  const walk = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) out += n.textContent ?? "";
    else if (n instanceof Element && !n.matches(SKIP) && n.tagName !== "BUTTON") {
      if (n.tagName === "LI" || n.tagName === "BR") out += " ";
      n.childNodes.forEach(walk);
      if (n.tagName === "LI") out += ". ";
    }
  };
  walk(el);
  return out.replace(/\s+/g, " ").replace(/\.\s*\./g, ".").trim();
}

function describe(el: HTMLElement): string {
  if (el.querySelector("pre")) {
    const lang = el.querySelector("[data-lang]")?.getAttribute("data-lang");
    const lines = (el.querySelector("pre")?.textContent ?? "").trim().split("\n").length;
    return `${lang ? `A ${lang} code example` : "A code example"}, ${lines} ${lines === 1 ? "line" : "lines"}, is on the page.`;
  }
  if (el.querySelector("table")) {
    const rows = el.querySelectorAll("tbody tr").length;
    const heads = Array.from(el.querySelectorAll("thead th")).map((th) => th.textContent?.trim()).filter(Boolean);
    return `A table with ${rows} ${rows === 1 ? "row" : "rows"}${heads.length ? `, with columns ${heads.join(", ")}` : ""}, is on the page.`;
  }
  return spoken(el);
}

// The blocks of a section, starting at its heading. A top-level heading reads
// the whole page.
export function sectionBlocks(heading: HTMLElement): Block[] {
  const lvl = level(heading);
  const blocks: Block[] = [{ el: heading, text: spoken(heading) }];
  for (let el = heading.nextElementSibling; el; el = el.nextElementSibling) {
    const l = level(el);
    if (l && lvl > 1 && l <= lvl) break;
    if (!(el instanceof HTMLElement) || el.matches(SKIP)) continue;
    const text = l ? spoken(el) : describe(el);
    if (text) blocks.push({ el, text });
  }
  return blocks;
}

// Short pieces: some browsers stop a long utterance after about 15 seconds, and
// the natural voice starts sooner on a short first sentence.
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
  b.el.classList.add(MARK);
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
const loading: Record<string, [number, number]> = {};

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL("./voice.worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e: MessageEvent) => {
    const m = e.data as { type: string; id?: number; audio?: Float32Array; rate?: number; file?: string; loaded?: number; total?: number };
    if (m.type === "progress" && m.file) {
      loading[m.file] = [m.loaded ?? 0, m.total ?? 0];
      const [got, all] = Object.values(loading).reduce(([a, b], [x, y]) => [a + x, b + y], [0, 0]);
      if (all > 5e6 && got < all) set({ note: `Downloading the natural voice: ${Math.round(got / 1e6)} of ${Math.round(all / 1e6)} MB, once only` });
    } else if (m.type === "audio" && m.id !== undefined) {
      waiting.get(m.id)?.ok({ audio: m.audio!, rate: m.rate! });
      waiting.delete(m.id);
    } else if (m.type === "error") {
      const ids = m.id !== undefined && m.id >= 0 ? [m.id] : [...waiting.keys()];
      ids.forEach((id) => {
        waiting.get(id)?.fail();
        waiting.delete(id);
      });
    }
  };
  worker.onerror = () => {
    waiting.forEach((w) => w.fail());
    waiting.clear();
  };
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
    } catch {
      if (token !== run) return;
      naturalBroken = true;
      set({ note: "The natural voice could not start here, so the browser voice is reading instead." });
      return speakBlock(block, token);
    }
    if (token !== run) return;
    if (state.note.startsWith("Downloading") || state.note.startsWith("Loading")) set({ note: "" });
    await playBuffer(audio);
  }
  if (token === run) stop();
}

// ---- shared controls -------------------------------------------------------

function speakBlock(i: number, token: number) {
  if (token !== run) return;
  if (i >= queue.length) return stop();
  if (isNatural()) {
    void readNatural(i, token);
    return;
  }
  if (!browserSpeech()) return stop();
  set({ index: i, status: "playing" });
  mark(i);
  if (speechSynthesis.paused) speechSynthesis.resume();
  const chunks = pieces(queue[i].text);
  const voice = pickVoice();
  chunks.forEach((c, n) => {
    const u = new SpeechSynthesisUtterance(c);
    u.rate = state.rate;
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    } else u.lang = "en-GB";
    if (n === chunks.length - 1) u.onend = () => speakBlock(i + 1, token);
    u.onerror = (e) => {
      if (e.error !== "interrupted" && e.error !== "canceled" && token === run) stop();
    };
    speechSynthesis.speak(u);
  });
}

function halt() {
  if (browserSpeech()) speechSynthesis.cancel();
  if (worker && waiting.size) {
    // Drop sentences asked for by the reading that just ended.
    worker.postMessage({ type: "cancel", upTo: ids });
    waiting.forEach((w) => w.fail());
    waiting.clear();
    made.clear();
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
  if (!supported() || !blocks.length) return;
  run += 1;
  halt();
  if (isNatural()) {
    // Created inside the click, so the browser lets it make sound.
    ctx ??= new AudioContext();
    void ctx.resume();
    if (!worker) set({ note: "Loading the natural voice…" });
  }
  queue = blocks;
  set({ title, total: blocks.length, status: "playing" });
  speakBlock(from, run);
}

export function pause() {
  if (state.status !== "playing") return;
  if (isNatural()) void ctx?.suspend();
  else speechSynthesis.pause();
  set({ status: "paused" });
}

export function resume() {
  if (state.status !== "paused") return;
  if (isNatural()) void ctx?.resume();
  else speechSynthesis.resume();
  set({ status: "playing" });
}

export function stop() {
  run += 1;
  halt();
  queue.forEach((b) => b.el.classList.remove(MARK));
  queue = [];
  set({ status: "idle", title: "", index: 0, total: 0, note: naturalBroken ? state.note : "" });
}

// Move by whole blocks; also how a new speed or voice takes effect.
export function jump(delta: number) {
  if (state.status === "idle") return;
  const to = Math.min(Math.max(state.index + delta, 0), queue.length - 1);
  run += 1;
  halt();
  if (isNatural()) void ctx?.resume();
  set({ status: "playing" });
  speakBlock(to, run);
}

export function setRate(rate: number) {
  set({ rate });
  savePrefs();
  if (state.status !== "idle") jump(0);
}

export function setVoice(voice: string) {
  if (voice.startsWith("kokoro:")) naturalBroken = false;
  set({ voice, note: "" });
  savePrefs();
  if (state.status !== "idle") {
    if (isNatural()) ctx ??= new AudioContext();
    jump(0);
  }
}
