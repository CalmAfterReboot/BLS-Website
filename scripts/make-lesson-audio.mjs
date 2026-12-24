// Makes the lesson audio ahead of time, so read aloud starts at once.
//
//   node scripts/make-lesson-audio.mjs collect <content folder> <sentences.json>
//   node scripts/make-lesson-audio.mjs collect-public <sentences.json>
//   node scripts/make-lesson-audio.mjs speak <sentences.json> <output folder> [part/parts]
//
// `collect` needs a built site (npm run build) and Playwright. It opens every
// private page and plays "Walk me through this page" with a silent stand-in voice, so
// the sentences are exactly the ones the page would speak. `speak` needs ffmpeg.
// It skips clips that already exist, so it can be stopped and run again.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { createHash } from "node:crypto";

const VOICE = process.env.VOICE || "bf_isabella";
const PORT = Number(process.env.PORT || 3977);
const [command, ...args] = process.argv.slice(2);

if (command === "collect") await collect(resolve(args[0]), args[1]);
else if (command === "collect-public") await collectPublic(args[0]);
else if (command === "speak") await speak(args[0], args[1], args[2] ?? "1/1");
else {
  console.error("usage: collect <content folder> <sentences.json> | speak <sentences.json> <output folder> [part/parts]");
  process.exit(1);
}

async function collect(content, out) {
  const { chromium } = await import("playwright");
  const pages = readdirSync(content, { recursive: true })
    .map((n) => String(n).split(sep).join("/"))
    .filter((n) => n.endsWith(".md") && !/(^|\/)\./.test(n))
    .sort();
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], {
    stdio: "ignore",
    env: { ...process.env, VIP_SAMPLE_DIR: content, VIP_AUTH_MODE: "demo", VERCEL_ENV: "preview", AUTH_TRUST_HOST: "true", AUTH_SECRET: "only-used-while-collecting-sentences" },
  });
  const base = `http://localhost:${PORT}`;
  try {
    await up(base);
    const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
    const page = await browser.newPage();
    await page.addInitScript(() => {
      window.__said = new Set();
      window.Worker = class {
        postMessage(m) {
          if (m.type !== "speak") return;
          window.__said.add(m.text);
          setTimeout(() => this.onmessage?.({ data: { type: "audio", id: m.id, audio: new Float32Array(1), rate: 24000 } }), 0);
        }
        terminate() {}
      };
    });
    await page.goto(`${base}/vip/sign-in`);
    await page.getByRole("button", { name: /demo owner/i }).click();
    await page.waitForURL((u) => !String(u).includes("sign-in"));
    const all = new Set();
    for (const file of pages) {
      await page.goto(`${base}/vip/read/${file.slice(0, -3).split("/").map(encodeURIComponent).join("/")}`);
      const walk = page.getByRole("button", { name: /walk me through/i });
      await walk.click();
      await walk.waitFor();
      // The player goes away when the last sentence has "played".
      await page.getByRole("button", { name: /^stop/i }).waitFor({ state: "detached", timeout: 120_000 });
      const said = await page.evaluate(() => [...window.__said]);
      said.forEach((s) => all.add(s));
      console.log(file, said.length);
    }
    await browser.close();
    writeFileSync(out, JSON.stringify([...all]));
    console.log(all.size, "sentences");
  } finally {
    server.kill();
  }
}

// The public pages the build made, and what each would read.
async function collectPublic(out) {
  const { chromium } = await import("playwright");
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { stdio: "ignore" });
  const base = `http://localhost:${PORT}`;
  try {
    await up(base);
    const built = JSON.parse(readFileSync(".next/prerender-manifest.json", "utf8"));
    const paths = Object.keys(built.routes).filter((p) => !/^\/(vip|api|_)|\.\w+$|audit-viewer/.test(p)).sort();
    if (!paths.length) throw new Error("no public pages found: build the site first");
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.route("**/read-aloud/**", (route) => route.fulfill({ status: 404 }));
    await page.addInitScript(() => {
      window.__said = [];
      document.addEventListener("read-aloud-sentence", (e) => window.__said.push(e.detail));
    });
    const all = new Set();
    for (const path of paths) {
      const res = await page.goto(base + path, { waitUntil: "load" });
      if (!res?.ok()) continue; // a hidden page
      // Let the page finish settling: animations hide text until they have run.
      await page.waitForTimeout(1500);
      await page.getByRole("button", { name: "Listen to this page" }).click();
      await page.waitForFunction(() => window.__said.length > 0, null, { timeout: 30_000 });
      const said = await page.evaluate(() => window.__said);
      said.forEach((s) => all.add(s));
      console.log(path, said.length);
    }
    await browser.close();
    writeFileSync(out, JSON.stringify([...all]));
    console.log(all.size, "sentences");
  } finally {
    server.kill();
  }
}

async function up(base) {
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(`${base}/vip/sign-in`);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw new Error("the site did not start");
}

async function speak(list, out, share) {
  const [part, parts] = share.split("/").map(Number);
  const { KokoroTTS } = await import("kokoro-js");
  const tts = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "cpu", session_options: { intraOpNumThreads: Number(process.env.THREADS || 0) } });
  const sentences = JSON.parse(readFileSync(list, "utf8")).filter((_, i) => i % parts === part - 1);
  let made = 0;
  for (const text of sentences) {
    // Same naming as src/lib/vip/content/clips.ts.
    const key = createHash("sha256").update(`${VOICE}\n${text}`).digest("hex").slice(0, 32);
    const file = join(out, "clips", key.slice(0, 2), `${key}.mp3`);
    if (existsSync(file)) continue;
    const sound = await tts.generate(text, { voice: VOICE });
    mkdirSync(dirname(file), { recursive: true });
    await mp3(sound.audio, sound.sampling_rate, `${file}.part`);
    renameSync(`${file}.part`, file);
    if (++made % 100 === 0) console.log(made, "of", sentences.length);
  }
  console.log("done:", made, "new clips");
}

function mp3(samples, rate, file) {
  return new Promise((ok, fail) => {
    const ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "f32le", "-ar", String(rate), "-ac", "1", "-i", "pipe:0", "-b:a", "32k", "-f", "mp3", file], { stdio: ["pipe", "inherit", "inherit"] });
    ff.on("close", (code) => (code === 0 ? ok() : fail(new Error(`ffmpeg ${code}`))));
    ff.stdin.end(Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength));
  });
}
