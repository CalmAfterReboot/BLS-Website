import { load } from "js-yaml";
import { baseOf, dirOf, titleFromName } from "./paths.ts";

// Builds folder listings, titles and reading order from a flat list of paths.

/** Display titles by path (files and folders). Missing entries fall back to the file name. */
export type Titles = Record<string, string>;

const FIXED: Titles = { design: "Design", course: "Course", defence: "Interview practice" };

export function titleFor(path: string, titles: Titles = {}): string {
  return titles[path] ?? FIXED[path] ?? titleFromName(baseOf(path));
}

export interface FolderView {
  path: string;
  folders: { path: string; title: string; count: number }[];
  files: { path: string; title: string }[];
}

const isReadme = (s: string) => /^readme\.md$/i.test(s);

/** Folder by folder: README first, then files and folders in numeric order. */
export function comparePaths(a: string, b: string): number {
  const sa = a.split("/");
  const sb = b.split("/");
  for (let i = 0; i < Math.min(sa.length, sb.length); i++) {
    if (sa[i] === sb[i]) continue;
    const lastA = i === sa.length - 1;
    const lastB = i === sb.length - 1;
    if (lastA && isReadme(sa[i])) return -1;
    if (lastB && isReadme(sb[i])) return 1;
    return sa[i].localeCompare(sb[i], "en", { numeric: true });
  }
  return sa.length - sb.length;
}

export function sortPaths(paths: string[]): string[] {
  return [...paths].sort(comparePaths);
}

export function folderView(all: string[], folder: string, titles: Titles = {}): FolderView {
  const prefix = folder ? `${folder}/` : "";
  const inside = all.filter((p) => p.startsWith(prefix));
  const files = sortPaths(inside.filter((p) => dirOf(p) === folder)).map((p) => ({ path: p, title: titleFor(p, titles) }));
  const sub = new Map<string, number>();
  for (const p of inside) {
    const rest = p.slice(prefix.length);
    const i = rest.indexOf("/");
    if (i > 0) sub.set(prefix + rest.slice(0, i), (sub.get(prefix + rest.slice(0, i)) ?? 0) + 1);
  }
  const folders = [...sub.entries()]
    .sort(([a], [b]) => comparePaths(a, b))
    .flatMap(([path, count]) => {
      // A folder that holds only folders (course/steps) is skipped, so its folders show here directly.
      const inner = folderView(all, path, titles);
      return inner.files.length === 0 && inner.folders.length > 0 ? inner.folders : [{ path, title: titleFor(path, titles), count }];
    });
  return { path: folder, folders, files };
}

/**
 * Reading order. Previous and Next walk the whole top-level section (all of
 * design/, all of course/), crossing from one step's last lesson to the next
 * step's first. The sidebar lists the current folder.
 */
export function neighbours(all: string[], path: string) {
  const top = path.includes("/") ? `${path.split("/")[0]}/` : "";
  const section = sortPaths(top ? all.filter((p) => p.startsWith(top)) : all.filter((p) => !p.includes("/")));
  const i = section.indexOf(path);
  const siblings = sortPaths(all.filter((p) => dirOf(p) === dirOf(path)));
  return {
    index: i,
    total: section.length,
    prev: i > 0 ? section[i - 1] : null,
    next: i >= 0 && i < section.length - 1 ? section[i + 1] : null,
    siblings,
  };
}

/** Titles for the course, from course/index.json written by the course build. */
export function courseTitles(indexJson: string | null): Titles {
  if (!indexJson) return {};
  try {
    const idx = JSON.parse(indexJson) as { course?: string; steps?: { id: string; title?: string; lessons?: { title?: string; path?: string }[] }[] };
    const t: Titles = {};
    for (const s of idx.steps ?? []) {
      if (s.title) t[`course/steps/${s.id}`] = s.title;
      for (const l of s.lessons ?? []) if (l.path && l.title) t[`course/${l.path}`] = l.title;
    }
    return t;
  } catch {
    return {};
  }
}

export interface Source {
  title: string;
  url?: string;
  kind?: string;
  checked?: string;
  note?: string;
}

export interface FrontMatter {
  title?: string;
  hours?: string;
  status?: string;
  months?: string;
  step?: string;
  sources: Source[];
  checks: string[];
  other: [string, string][];
}

const str = (v: unknown): string | undefined =>
  v === null || v === undefined ? undefined : v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === "object" ? undefined : String(v);

const KNOWN = new Set(["id", "title", "hours", "status", "months", "step", "sources", "validated", "resources"]);

function toSources(v: unknown): Source[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((x): Source[] => {
    if (typeof x === "string") return [{ title: x }];
    if (!x || typeof x !== "object") return [];
    const o = x as Record<string, unknown>;
    const title = str(o.title) ?? str(o.name) ?? str(o.url);
    if (!title) return [];
    const url = str(o.url);
    return [{
      title,
      url: url && /^https?:\/\//.test(url) ? url : undefined,
      kind: str(o.kind) ?? str(o.type),
      checked: str(o.checked),
      note: str(o.note) ?? str(o.why),
    }];
  });
}

/** Split YAML front matter from the body. Bad YAML shows the page without a header, never an error. */
export function splitFrontMatter(src: string): { front: FrontMatter; body: string; raw: string | null } {
  const empty: FrontMatter = { sources: [], checks: [], other: [] };
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { front: empty, body: src, raw: null };
  const body = src.slice(m[0].length);
  let data: unknown;
  try {
    data = load(m[1]);
  } catch {
    return { front: empty, body, raw: m[1] };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return { front: empty, body, raw: m[1] };
  const d = data as Record<string, unknown>;
  const checks = Array.isArray(d.validated) ? d.validated.map(str).filter((x): x is string => !!x) : [];
  const other = Object.entries(d)
    .filter(([k, v]) => !KNOWN.has(k) && str(v) !== undefined)
    .map(([k, v]) => [k, str(v)!] as [string, string]);
  return {
    front: {
      title: str(d.title),
      hours: str(d.hours),
      status: str(d.status),
      months: str(d.months),
      step: str(d.step),
      sources: [...toSources(d.sources), ...toSources(d.resources)],
      checks,
      other,
    },
    body,
    raw: m[1],
  };
}

/** How a resource's "checked" value reads on the page. */
export function checkedLabel(c?: string): string | null {
  if (!c) return null;
  const d = c.match(/^(\d{4}-\d{2}-\d{2})\s*(?:\((.*)\))?\s*$/);
  if (d) return d[2] ? `Checked ${d[1]}: ${d[2]}` : `Link checked ${d[1]}`;
  if (/^your copy$/i.test(c.trim())) return "Your own copy";
  if (/^not opened/i.test(c)) return "Not checked yet. Open it yourself before relying on it.";
  return c;
}
