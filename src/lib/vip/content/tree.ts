import { baseOf, dirOf, titleFromName } from "./paths";

// Builds folder listings and reading order from a flat list of paths.

export interface FolderView {
  path: string;
  folders: { path: string; title: string; count: number }[];
  files: { path: string; title: string }[];
}

const order = (a: string, b: string) => {
  const ra = /^readme\.md$/i.test(baseOf(a)) ? 0 : 1;
  const rb = /^readme\.md$/i.test(baseOf(b)) ? 0 : 1;
  return ra - rb || a.localeCompare(b, "en", { numeric: true });
};

export function sortPaths(paths: string[]): string[] {
  return [...paths].sort(order);
}

export function folderView(all: string[], folder: string): FolderView {
  const prefix = folder ? `${folder}/` : "";
  const inside = all.filter((p) => p.startsWith(prefix));
  const files = sortPaths(inside.filter((p) => dirOf(p) === folder)).map((p) => ({ path: p, title: titleFromName(baseOf(p)) }));
  const sub = new Map<string, number>();
  for (const p of inside) {
    const rest = p.slice(prefix.length);
    const i = rest.indexOf("/");
    if (i > 0) sub.set(prefix + rest.slice(0, i), (sub.get(prefix + rest.slice(0, i)) ?? 0) + 1);
  }
  const folders = [...sub.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true }))
    .map(([path, count]) => ({ path, title: titleFromName(baseOf(path)), count }));
  return { path: folder, folders, files };
}

/** Reading order inside one folder, for Previous and Next. */
export function neighbours(all: string[], path: string) {
  const siblings = sortPaths(all.filter((p) => dirOf(p) === dirOf(path)));
  const i = siblings.indexOf(path);
  return {
    index: i,
    total: siblings.length,
    prev: i > 0 ? siblings[i - 1] : null,
    next: i >= 0 && i < siblings.length - 1 ? siblings[i + 1] : null,
    siblings,
  };
}

/** First "# Heading" in a Markdown body, else a title from the file name. */
export function titleOf(path: string, body: string, front?: Record<string, string>): string {
  if (front?.title) return front.title;
  const m = body.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : titleFromName(baseOf(path));
}

/** Split simple YAML front matter (top-level "key: value" lines) from the body. */
export function splitFrontMatter(src: string): { front: Record<string, string>; body: string; raw: string | null } {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { front: {}, body: src, raw: null };
  const front: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (kv && kv[2] !== "") front[kv[1]] = kv[2].replace(/^["']|["']$/g, "");
  }
  return { front, body: src.slice(m[0].length), raw: m[1] };
}
