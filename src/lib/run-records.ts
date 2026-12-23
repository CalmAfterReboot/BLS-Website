import { load } from "js-yaml";
import type { Decision } from "@/data/architecture";

// Proof that a part works comes from dated run records in the PUBLIC platform
// repository (docs/runs/, see its README). Only public data is read, nothing is
// sent, and only three fields are used: part, result and date. Anything else in
// a record never reaches this page.
const REPO = "CalmAfterReboot/BLS-platform";
const DIR = "docs/runs";
const MAX_RECORDS = 200;

export type Proof = { date: string; url: string };

type Listing = { name: string; type: string; download_url: string | null; html_url: string }[];

const NAME = /^(\d{4}-\d{2}-\d{2})-[a-z0-9-]+\.md$/;

function frontMatter(text: string): Record<string, unknown> {
  const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return {};
  try {
    const v = load(m[1]);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** Latest passing run record for each part id. Empty on any failure. */
export async function latestProofs(partIds: string[]): Promise<Map<string, Proof>> {
  const known = new Set(partIds);
  const out = new Map<string, Proof>();
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/contents/${DIR}?ref=main`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "bluelayersystems.com" },
      next: { revalidate: 3600 },
    });
    if (!res.ok) return out; // 404 until the first record exists
    const files = ((await res.json()) as Listing)
      .filter((f) => f.type === "file" && NAME.test(f.name) && f.download_url?.startsWith("https://raw.githubusercontent.com/") && f.html_url.startsWith("https://github.com/"))
      .sort((a, b) => b.name.localeCompare(a.name))
      .slice(0, MAX_RECORDS);
    await Promise.all(
      files.map(async (f) => {
        const r = await fetch(f.download_url!, { next: { revalidate: 3600 } });
        if (!r.ok) return;
        const fm = frontMatter(await r.text());
        const parts = (Array.isArray(fm.part) ? fm.part : [fm.part]).filter(
          (p): p is string => typeof p === "string" && known.has(p),
        );
        if (fm.result !== "pass" || parts.length === 0) return;
        const date = NAME.exec(f.name)![1];
        for (const p of parts) {
          const prev = out.get(p);
          if (!prev || prev.date < date) out.set(p, { date, url: f.html_url });
        }
      }),
    );
  } catch {
    // Network or parse failure: show the written statuses only.
  }
  return out;
}

/** A passing run record makes a part "running" and attaches the proof. */
export function withProofs(decisions: Decision[], proofs: Map<string, Proof>): Decision[] {
  return decisions.map((d) => {
    const proof = proofs.get(d.id);
    return proof ? { ...d, status: "running", proof } : d;
  });
}
