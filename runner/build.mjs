// Builds the runner into runner/dist: the Go compiler and linker as WebAssembly,
// the standard libraries an exercise may import, and the page itself.
// Uses the pinned Go version, downloading it (checksum verified) if the machine
// does not have it. Safe to run again: dist/ is rebuilt from nothing.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, copyFileSync, chmodSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const GO_VERSION = "1.27.5";
const TOOLCHAIN_SHA256 = "4759eb3a2fe575e774414e1d470f4ba6306dabcd41721064d788ef09836a1476";
// Packages an exercise can import; their dependencies come with them.
const PACKAGES = [
  "bufio", "bytes", "context", "crypto/hmac", "crypto/rand", "crypto/sha256", "crypto/subtle",
  "encoding/base64", "encoding/hex", "encoding/json", "errors", "fmt", "io", "log", "log/slog",
  "maps", "math", "net", "net/http", "net/http/httptest", "net/http/httputil", "net/url", "os",
  "slices", "sort", "strconv", "strings", "sync", "sync/atomic", "testing", "testing/internal/testdeps", "time",
];

const here = fileURLToPath(new URL(".", import.meta.url));
const dist = join(here, "dist");

async function goBinary() {
  for (const candidate of ["go", `/usr/local/go${GO_VERSION}/bin/go`]) {
    try {
      const v = execFileSync(candidate, ["env", "GOVERSION"], { env: { ...process.env, GOTOOLCHAIN: "local" } }).toString().trim();
      if (v === `go${GO_VERSION}`) return candidate;
    } catch {}
  }
  if (process.platform !== "linux" || process.arch !== "x64") throw new Error(`Install Go ${GO_VERSION}, then run this again.`);
  const root = join(tmpdir(), `go-toolchain-${GO_VERSION}`);
  const zip = `${root}.zip`;
  const url = `https://proxy.golang.org/golang.org/toolchain/@v/v0.0.1-go${GO_VERSION}.linux-amd64.zip`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`download failed: ${res.status} ${url}`);
  const data = Buffer.from(await res.arrayBuffer());
  const sum = createHash("sha256").update(data).digest("hex");
  if (sum !== TOOLCHAIN_SHA256) throw new Error(`checksum mismatch for ${url}: ${sum}`);
  writeFileSync(zip, data);
  rmSync(root, { recursive: true, force: true });
  execFileSync("unzip", ["-q", zip, "-d", root]);
  const unpacked = join(root, "golang.org", `toolchain@v0.0.1-go${GO_VERSION}.linux-amd64`);
  for (const dir of ["bin", "pkg/tool/linux_amd64"]) for (const f of readdirSync(join(unpacked, dir))) chmodSync(join(unpacked, dir, f), 0o755);
  return join(unpacked, "bin", "go");
}

const go = await goBinary();
const env = { ...process.env, GOOS: "js", GOARCH: "wasm", GOTOOLCHAIN: "local", CGO_ENABLED: "0", GOFLAGS: "" };
const run = (args) => execFileSync(go, args, { env, cwd: here, maxBuffer: 64 * 1024 * 1024 }).toString();
const goroot = run(["env", "GOROOT"]).trim();

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
const zipped = (name, data) => writeFileSync(join(dist, `${name}.gz`), gzipSync(data, { level: 9 }));

for (const tool of ["compile", "link"]) {
  const out = join(dist, `${tool}.wasm`);
  run(["build", "-trimpath", "-ldflags=-s -w", "-o", out, `cmd/${tool}`]);
  zipped(`${tool}.wasm`, readFileSync(out));
  rmSync(out);
}

// Every library in one file, with an index of where each one starts.
const listed = run(["list", "-export", "-deps", "-trimpath", "-f", "{{.ImportPath}} {{.Export}}", ...PACKAGES]);
const index = [];
const parts = [];
let offset = 0;
for (const line of listed.trim().split("\n")) {
  const [path, file] = line.split(" ");
  if (!file) continue;
  const data = readFileSync(file);
  index.push([path, offset, data.length]);
  parts.push(data);
  offset += data.length;
}
zipped("libs.bin", Buffer.concat(parts));
writeFileSync(join(dist, "libs.json"), JSON.stringify(index));

copyFileSync(join(goroot, "lib", "wasm", "wasm_exec.js"), join(dist, "wasm_exec.js"));
for (const f of readdirSync(join(here, "src"))) copyFileSync(join(here, "src", f), join(dist, f));
// The only pages allowed to drive the runner. vercel.json lists the same ones.
const parents = (process.env.RUNNER_PARENTS ?? "https://www.bluelayersystems.com https://bluelayersystems.com https://bls-website-psi.vercel.app").split(/\s+/).filter(Boolean);
writeFileSync(join(dist, "config.js"), `self.RUNNER_PARENTS = ${JSON.stringify(parents)};\n`);

const total = readdirSync(dist).reduce((n, f) => n + statSync(join(dist, f)).size, 0);
console.log(`runner built in runner/dist: ${index.length} libraries, ${(total / 1e6).toFixed(1)} MB to download`);
