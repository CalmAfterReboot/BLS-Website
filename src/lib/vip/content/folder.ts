import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";

// Demo mode only: serve the pages from a folder on this machine instead of the
// samples, so scripts/make-lesson-audio.mjs can read the real lessons.
export function loadFolder(): Record<string, string> | null {
  const dir = process.env.VIP_SAMPLE_DIR;
  if (!dir) return null;
  const names = readdirSync(dir, { recursive: true }) as string[];
  return Object.fromEntries(
    names.filter((n) => /\.(md|json)$/.test(n)).map((n) => [relative(dir, join(dir, n)).split(sep).join("/"), readFileSync(join(dir, n), "utf8")]),
  );
}

/** A clip from the same folder's clips/, for trying pre-made audio in demo mode. */
export function loadFolderClip(path: string): Uint8Array | null {
  const dir = process.env.VIP_SAMPLE_DIR;
  if (!dir) return null;
  try {
    return readFileSync(join(dir, path));
  } catch {
    return null;
  }
}
