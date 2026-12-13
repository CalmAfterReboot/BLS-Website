import fs from "node:fs";
import path from "node:path";
import { createReader } from "@keystatic/core/reader";
import keystaticConfig from "../../keystatic.config";

// Posts are managed in the Keystatic editor (/keystatic) and stored as
// Markdown with frontmatter in content/posts/. The reader handles the
// frontmatter; the body is rendered with the same MarkdownView as case
// studies so posts and case studies look the same.
const reader = createReader(process.cwd(), keystaticConfig);
const CONTENT_DIR = path.join(process.cwd(), "content", "posts");

export interface PostMeta {
  slug: string;
  title: string;
  summary: string;
  date: string;
  layer: string;
}

// Drafts show in `next dev` so they can be previewed, never in a build.
const showDrafts = process.env.NODE_ENV === "development";

export async function listPosts(): Promise<PostMeta[]> {
  const entries = await reader.collections.posts.all();
  return entries
    .filter((e) => showDrafts || !e.entry.draft)
    .map((e) => ({
      slug: e.slug,
      title: e.entry.title,
      summary: e.entry.summary,
      date: e.entry.date ?? "",
      layer: e.entry.layer,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function getPost(slug: string): Promise<{ meta: PostMeta; body: string } | null> {
  const meta = (await listPosts()).find((p) => p.slug === slug);
  if (!meta) return null;
  const raw = fs.readFileSync(path.join(CONTENT_DIR, `${slug}.md`), "utf8");
  const body = raw.replace(/^---\n[\s\S]*?\n---\n?/, "");
  return { meta, body };
}

export function formatDate(iso: string): string {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
