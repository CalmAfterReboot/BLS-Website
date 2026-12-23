// Copies the speech runtime (ONNX Runtime Web, the build the natural voice's
// library expects) into public/vip-tts/, so the browser loads it from this
// site rather than from a third-party script host. Runs before every build;
// safe to run again. The folder is not committed.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const nm = join(process.cwd(), "node_modules");
const candidates = [
  join(nm, "@huggingface", "transformers", "node_modules", "onnxruntime-web"),
  join(nm, "onnxruntime-web"),
];
const ort = candidates.find((d) => existsSync(join(d, "package.json")));
if (!ort) throw new Error("onnxruntime-web is not installed; run npm ci");
const want = JSON.parse(readFileSync(join(nm, "@huggingface", "transformers", "package.json"), "utf8")).dependencies["onnxruntime-web"];
const have = JSON.parse(readFileSync(join(ort, "package.json"), "utf8")).version;
if (want !== have) throw new Error(`speech runtime ${have} does not match the ${want} the library expects`);

const out = join(process.cwd(), "public", "vip-tts");
mkdirSync(out, { recursive: true });
for (const f of ["ort-wasm-simd-threaded.jsep.mjs", "ort-wasm-simd-threaded.jsep.wasm"]) {
  copyFileSync(join(ort, "dist", f), join(out, f));
}
console.log(`voice runtime ${have} copied to public/vip-tts/`);
