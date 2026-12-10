import fs from "node:fs";
import path from "node:path";

// Methods: write-ups of engineering methods I use but did not invent. Same
// shape as case studies (one Markdown file each, first H1 is the title, the
// first paragraph is the intro), kept in a separate folder so credit and
// framing stay distinct from my own production work.
export interface MethodMeta {
  slug: string;
  file: string;
  title: string;
  intro: string;
}

const CONTENT_DIR = path.join(process.cwd(), "content", "methods");

function parseMeta(file: string, raw: string): MethodMeta {
  const lines = raw.split("\n");
  const title = (lines.find((l) => l.startsWith("# ")) || "# Untitled").replace(/^#\s+/, "").trim();
  const introLine = lines.find((l) => l.trim().length > 0 && !l.startsWith("#")) || "";
  const intro = introLine.replace(/^\*\*[^*]+:\*\*\s*/, "").trim();
  return { slug: file.replace(/\.md$/, ""), file, title, intro };
}

export function listMethods(): MethodMeta[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  return fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((file) => parseMeta(file, fs.readFileSync(path.join(CONTENT_DIR, file), "utf8")));
}

export function getMethodBySlug(slug: string): { meta: MethodMeta; body: string } | null {
  const meta = listMethods().find((m) => m.slug === slug);
  if (!meta) return null;
  return { meta, body: fs.readFileSync(path.join(CONTENT_DIR, meta.file), "utf8") };
}
