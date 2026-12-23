import "server-only";
import { getVipConfig } from "../config";
import { getGithubUserToken } from "../token";
import { MAX_BYTES, isContentPath } from "./paths";
import { githubStore } from "./github";
import { CLIP_BRANCH, clipPath } from "./clips";
import { ConflictError, NotSignedInError, type ContentStore } from "./types";
import { SAMPLE_CLIPS, SAMPLE_FILES, SAMPLE_IMAGES } from "./sample";
import { loadFolder, loadFolderClip } from "./folder";

// Where members content is read from and written to. Both implementations run
// on the server only, at request time; nothing is baked into the build.

export { ConflictError, NotSignedInError } from "./types";
export type { ContentStore, FileBody, FileEntry } from "./types";

// ---------------------------------------------------------------- Sample ----
// Demo mode: an in-memory copy of sample files, per server instance. Edits are
// lost on restart, which is fine for a preview.

type Mem = Map<string, { content: string; v: number }>;
const g = globalThis as unknown as { __vipSample?: Mem };

function sampleStore(): ContentStore {
  if (!g.__vipSample) g.__vipSample = new Map(Object.entries(loadFolder() ?? SAMPLE_FILES).map(([p, c]) => [p, { content: c, v: 1 }]));
  const mem = g.__vipSample;
  const shaOf = (p: string, v: number) => `sample-${v}-${p.length}`;
  return {
    kind: "sample",
    async list() {
      return [...mem.keys()].filter(isContentPath).sort().map((path) => ({ path }));
    },
    async read(path) {
      const f = mem.get(path);
      return f ? { path, content: f.content, sha: shaOf(path, f.v) } : null;
    },
    async readBytes(path) {
      const svg = SAMPLE_IMAGES[path];
      return svg ? new TextEncoder().encode(svg) : null;
    },
    async write(path, content, sha) {
      const f = mem.get(path);
      if (f ? sha !== shaOf(path, f.v) : sha !== null) throw new ConflictError("changed since it was opened");
      const v = (f?.v ?? 0) + 1;
      mem.set(path, { content, v });
      return { sha: shaOf(path, v) };
    },
    async remove(path, sha) {
      const f = mem.get(path);
      if (!f) return;
      if (sha !== shaOf(path, f.v)) throw new ConflictError("changed since it was opened");
      mem.delete(path);
    },
  };
}

/** The store for the signed-in owner. Callers must have run the owner check first. */
export async function getStore(): Promise<ContentStore> {
  const cfg = getVipConfig();
  if (!cfg.enabled) throw new Error("members area is off");
  if (cfg.authMode === "demo") return sampleStore();
  const token = await getGithubUserToken();
  if (!token) throw new NotSignedInError("no GitHub token in session");
  return githubStore(cfg.repo, cfg.ref, token);
}

/** One pre-made audio clip, or null. Same owner rule as getStore. */
export async function readClip(key: string): Promise<Uint8Array | null> {
  const cfg = getVipConfig();
  if (!cfg.enabled) throw new Error("members area is off");
  if (cfg.authMode === "demo") return SAMPLE_CLIPS[key] ?? loadFolderClip(clipPath(key));
  const token = await getGithubUserToken();
  if (!token) throw new NotSignedInError("no GitHub token in session");
  return githubStore(cfg.repo, CLIP_BRANCH, token).readBytes(clipPath(key));
}

export function checkSize(content: string): boolean {
  return Buffer.byteLength(content, "utf8") <= MAX_BYTES;
}
