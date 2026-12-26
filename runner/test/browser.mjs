// Runs the built runner in a real browser, on its own origin, with the headers
// from vercel.json and a parent page that is isolated like the members area.
// Usage: node test/browser.mjs <folder with the exercise's .go files>
// Build first with: RUNNER_PARENTS=http://localhost:4600 node build.mjs
import { createServer } from "node:http";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const { chromium } = createRequire(import.meta.url)("playwright");
const root = fileURLToPath(new URL("..", import.meta.url));
const folder = process.argv[2];
const files = readdirSync(folder).filter((f) => f.endsWith(".go")).map((name) => ({ name, content: readFileSync(join(folder, name), "utf8") }));

const PARENT = "http://localhost:4600";
const RUNNER = "http://127.0.0.1:4601";
const headers = Object.fromEntries(JSON.parse(readFileSync(join(root, "vercel.json"), "utf8")).headers[0].headers.map((h) => [h.key, h.value]));
headers["Content-Security-Policy"] = headers["Content-Security-Policy"].replace(/frame-ancestors .*/, `frame-ancestors ${PARENT}`);
const types = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".gz": "application/gzip" };

const runner = createServer((req, res) => {
  const name = new URL(req.url, RUNNER).pathname.slice(1) || "index.html";
  const file = join(root, "dist", name);
  if (name.includes("..") || !existsSync(file)) return res.writeHead(404, headers).end();
  res.writeHead(200, { ...headers, "Content-Type": types[name.slice(name.lastIndexOf("."))] ?? "application/octet-stream", "Cache-Control": "max-age=3600" });
  res.end(readFileSync(file));
}).listen(4601, "127.0.0.1");
const parent = createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html", "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "credentialless" });
  res.end(`<!doctype html><iframe src="${RUNNER}/"></iframe><script>
    const frame = document.querySelector("iframe");
    let n = 0;
    window.run = (files) => new Promise((done) => {
      const id = ++n, phases = [], t = performance.now();
      addEventListener("message", function on(e) {
        if (e.origin !== "${RUNNER}" || e.data.id !== id) return;
        if (e.data.type === "bls-status") phases.push([e.data.phase, Math.round(performance.now() - t)]);
        if (e.data.type === "bls-result") { removeEventListener("message", on); done({ ...e.data, phases, total: Math.round(performance.now() - t) }); }
      });
      frame.contentWindow.postMessage({ type: "bls-run", id, files }, "${RUNNER}");
    });
  </script>`);
}).listen(4600, "localhost");

const browser = await chromium.launch();
const page = await browser.newPage();
const problems = [];
page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
try {
  await page.goto(PARENT);
  await page.waitForLoadState("load");
  const run = (f) => page.evaluate((x) => window.run(x), f);
  const show = (label, r) => console.log(label, JSON.stringify({ ok: r.ok, stage: r.stage, ms: r.ms, total: r.total, phases: r.phases }));

  const first = await run(files);
  show("first run ", first);
  assert.equal(first.ok, true, first.output + problems.join("\n"));
  const second = await run(files);
  show("second run", second);
  assert.equal(second.ok, true);

  const edit = (name, from, to) => files.map((f) => (f.name === name ? (assert.ok(f.content.includes(from), from), { ...f, content: f.content.replace(from, to) }) : f));
  const broken = await run(files.map((f) => (f.name === "auth.go" ? { ...f, content: f.content + "\nfunc oops() { x := 1 }\n" } : f)));
  show("compile error", broken);
  assert.equal(broken.stage, "compile");
  assert.match(broken.output, /declared and not used/);

  // Code under test cannot reach anything but the runner itself.
  const escape = [{ name: "a.go", content: "package a\n" }, { name: "a_test.go", content: `package a

import (
	"syscall/js"
	"testing"
)

func TestEscape(t *testing.T) {
	done := make(chan string, 1)
	ok := js.FuncOf(func(js.Value, []js.Value) any { done <- "reached"; return nil })
	no := js.FuncOf(func(js.Value, []js.Value) any { done <- "blocked"; return nil })
	js.Global().Call("fetch", "${PARENT}/", map[string]any{"mode": "no-cors"}).Call("then", ok, no)
	t.Log(<-done)
}
` }];
  const out = await run(escape);
  if (out.stage === "test") assert.match(out.output, /blocked/);
  console.log("escape attempt:", out.stage, out.output.trim().split("\n").slice(0, 3).join(" | "));

  const loop = await run([{ name: "a.go", content: "package a\n" }, { name: "a_test.go", content: 'package a\n\nimport "testing"\n\nfunc TestLoop(t *testing.T) {\n\tfor {\n\t}\n}\n' }]);
  show("endless loop", loop);
  assert.match(loop.output, /Stopped after 30 seconds/);
  const after = await run(files);
  show("run after stop", after);
  assert.equal(after.ok, true);

  if (process.env.TRY) for (const [name, from, to] of JSON.parse(process.env.TRY)) {
    const r = await run(edit(name, from, to));
    console.log(`edit ${from} -> ${to}: ok=${r.ok}`, r.output.split("\n").filter((l) => /FAIL|_test.go:/.test(l)).join(" | "));
  }
  console.log("\n" + first.output);
} finally {
  await browser.close();
  runner.close();
  parent.close();
}
