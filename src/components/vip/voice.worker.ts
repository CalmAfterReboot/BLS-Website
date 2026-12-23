/// <reference lib="webworker" />
// Natural voice for read aloud: the open Kokoro speech model (82 million
// parameters, Apache 2.0) running inside the reader's own browser, in this
// worker so the page stays responsive. Only the model and voice files are
// downloaded (from Hugging Face, once, then cached by the browser); the text
// being read never leaves the browser.

import { KokoroTTS, env } from "kokoro-js";

const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
// The speech runtime is served from this site (copied at build time), so no
// script comes from a third party.
env.wasmPaths = "/vip-tts/";

type In =
  | { type: "load" }
  | { type: "one-thread" }
  | { type: "cancel"; upTo: number }
  | { type: "speak"; id: number; text: string; voice: string; speed: number };

let tts: Promise<KokoroTTS> | null = null;

// Tells the page whether the model is already stored in this browser.
async function reportSource() {
  let saved = false;
  try {
    const cache = await caches.open("transformers-cache");
    saved = !!(await cache.match(`https://huggingface.co/${MODEL}/resolve/main/onnx/model_quantized.onnx`));
  } catch {
    /* no cache available: treat as not saved */
  }
  postMessage({ type: "source", saved });
}

function load(): Promise<KokoroTTS> {
  if (!tts) {
    tts = reportSource().then(() => KokoroTTS.from_pretrained(MODEL, {
      dtype: "q8",
      device: "wasm",
      progress_callback: (p: { status?: string; loaded?: number; total?: number; file?: string }) => {
        if (p.status === "progress" && p.total) postMessage({ type: "progress", file: p.file ?? "", loaded: p.loaded ?? 0, total: p.total });
        if (p.status === "done" && p.file) postMessage({ type: "progress", file: p.file, done: true });
      },
    })).then((model) => {
      postMessage({ type: "loaded" });
      return model;
    }).catch((e) => {
      tts = null;
      throw e;
    });
  }
  return tts;
}

// One request at a time: the model is not shared between overlapping runs, and
// the page asks for the next sentences in reading order anyway.
// A cancel (reader stopped or skipped) drops requests still waiting.
let chain: Promise<void> = Promise.resolve();
let skipUpTo = 0;
self.onmessage = (e: MessageEvent<In>) => {
  const m = e.data;
  if (m.type === "cancel") {
    skipUpTo = Math.max(skipUpTo, m.upTo);
    return;
  }
  if (m.type === "one-thread") {
    // The library offers no setting for this; the runtime picks its thread
    // count from the processor count, so report one before it loads.
    Object.defineProperty(self.navigator, "hardwareConcurrency", { value: 1, configurable: true });
    return;
  }
  chain = chain.then(() => handle(m));
};

async function handle(m: Exclude<In, { type: "cancel" | "one-thread" }>) {
  try {
    if (m.type === "load") {
      await load();
      postMessage({ type: "ready" });
      return;
    }
    if (m.id <= skipUpTo) return;
    const model = await load();
    const out = await model.generate(m.text, { voice: m.voice as "bf_emma", speed: m.speed });
    const audio = out.audio as Float32Array;
    postMessage({ type: "audio", id: m.id, audio, rate: out.sampling_rate }, [audio.buffer]);
  } catch (err) {
    // Detail stays in this browser's console; the page shows a plain message.
    console.error("natural voice", err);
    postMessage({ type: "error", id: m.type === "speak" ? m.id : -1 });
  }
}
