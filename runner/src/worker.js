// Runs in a background thread, so the page can stop it if it never finishes.
importScripts("gofs.js", "wasm_exec.js", "gorun.js");

let toolchain; // loaded once, then reused

async function bytes(name) {
  const res = await fetch(name);
  if (!res.ok) throw new Error(`could not load ${name} (${res.status})`);
  const data = new Uint8Array(await res.arrayBuffer());
  if (data[0] !== 0x1f || data[1] !== 0x8b) return data; // already unpacked by the server
  const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function load() {
  const [compile, link, libs, index] = await Promise.all([
    bytes("compile.wasm.gz"),
    bytes("link.wasm.gz"),
    bytes("libs.bin.gz"),
    fetch("libs.json").then((r) => r.json()),
  ]);
  let importcfg = "";
  index.forEach(([path, offset, length], i) => {
    goFiles.write(`/lib/${i}.a`, libs.subarray(offset, offset + length));
    importcfg += `packagefile ${path}=/lib/${i}.a\n`;
  });
  return { compile: await WebAssembly.compile(compile), link: await WebAssembly.compile(link), importcfg };
}

self.onmessage = async ({ data }) => {
  const { id, files } = data;
  const step = (phase) => self.postMessage({ type: "status", id, phase });
  try {
    if (!toolchain) {
      step("downloading");
      toolchain = load();
    }
    const ready = await toolchain;
    const started = performance.now();
    const result = await goRunner.runTests(ready, files, step);
    self.postMessage({ type: "result", id, ...result, ms: Math.round(performance.now() - started) });
  } catch (e) {
    toolchain = undefined;
    self.postMessage({ type: "result", id, ok: false, stage: "runner", output: `The runner failed: ${e.message}\n`, ms: 0 });
  }
};
