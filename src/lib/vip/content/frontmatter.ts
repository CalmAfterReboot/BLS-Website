import { SLUG_RE, type VipPost } from "./types";

// Minimal "key: value" front matter parser. Deliberately small: no YAML
// features, no code execution, unknown keys ignored.
export function parsePost(slug: string, raw: string): VipPost | null {
  if (!SLUG_RE.test(slug)) return null;
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const meta: Record<string, string> = {};
  let body = raw;
  if (m) {
    body = m[2];
    for (const line of m[1].split(/\r?\n/)) {
      const kv = line.match(/^([a-zA-Z_]+):\s*(.*)$/);
      if (kv) meta[kv[1].toLowerCase()] = kv[2].replace(/^["']|["']$/g, "").trim();
    }
  }
  return {
    slug,
    title: meta.title || slug,
    summary: meta.summary || "",
    date: /^\d{4}-\d{2}-\d{2}$/.test(meta.date ?? "") ? meta.date : "",
    layer: meta.layer || "Platform",
    body,
  };
}
