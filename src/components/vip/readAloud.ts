"use client";

// Read aloud with the browser's own speech (Web Speech API). Nothing leaves the
// browser, there is no key, and it does not touch the assistant's allowance.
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
};

const PREFS = "bls-read-aloud";
const SKIP = "[data-read-skip]";

let state: ReadState = { status: "idle", title: "", index: 0, total: 0, rate: 1, voice: "" };
let queue: Block[] = [];
let run = 0;
const listeners = new Set<() => void>();

function set(patch: Partial<ReadState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));
export const getState = () => state;
const idle: ReadState = { status: "idle", title: "", index: 0, total: 0, rate: 1, voice: "" };
export const getServerState = () => idle;

export const supported = () => typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;

export function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS) ?? "{}") as { rate?: number; voice?: string };
    set({ rate: typeof p.rate === "number" && p.rate >= 0.5 && p.rate <= 2 ? p.rate : 1, voice: typeof p.voice === "string" ? p.voice : "" });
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
  if (!supported()) return [];
  const rank = (v: SpeechSynthesisVoice) => (v.lang === "en-GB" ? 0 : v.lang.startsWith("en") ? 1 : 2) * 2 + (v.localService ? 0 : 1);
  return speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en")).sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

function pickVoice(): SpeechSynthesisVoice | undefined {
  const all = voices();
  return all.find((v) => v.voiceURI === state.voice) ?? all[0];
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

// Short pieces: some browsers stop a long utterance after about 15 seconds.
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

function speakBlock(i: number, token: number) {
  if (token !== run) return;
  if (i >= queue.length) return stop();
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

export function play(title: string, blocks: Block[], from = 0) {
  if (!supported() || !blocks.length) return;
  run += 1;
  speechSynthesis.cancel();
  queue = blocks;
  set({ title, total: blocks.length });
  speakBlock(from, run);
}

export function pause() {
  if (state.status !== "playing") return;
  speechSynthesis.pause();
  set({ status: "paused" });
}

export function resume() {
  if (state.status !== "paused") return;
  speechSynthesis.resume();
  set({ status: "playing" });
}

export function stop() {
  run += 1;
  if (supported()) speechSynthesis.cancel();
  queue.forEach((b) => b.el.classList.remove(MARK));
  queue = [];
  set({ status: "idle", title: "", index: 0, total: 0 });
}

// Move by whole blocks; also how a new speed or voice takes effect.
export function jump(delta: number) {
  if (state.status === "idle") return;
  const to = Math.min(Math.max(state.index + delta, 0), queue.length - 1);
  run += 1;
  speechSynthesis.cancel();
  speakBlock(to, run);
}

export function setRate(rate: number) {
  set({ rate });
  savePrefs();
  if (state.status !== "idle") jump(0);
}

export function setVoice(voice: string) {
  set({ voice });
  savePrefs();
  if (state.status !== "idle") jump(0);
}
