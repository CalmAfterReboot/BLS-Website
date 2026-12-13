import "server-only";
import { parsePost } from "./frontmatter";
import { SLUG_RE, type ContentProvider, type VipPostMeta } from "./types";

// Reads posts from a private Git repository at request time, with a read-only
// token held in a server-side environment variable. Layout expected in the
// content repository:  posts/<slug>.md  (front matter: title, summary, date, layer)
//
// Responses are never cached by Next (cache: "no-store"), so private content
// cannot end up in the build output or the shared data cache.

const POSTS_DIR = "posts";
const TIMEOUT_MS = 8000;

class UpstreamError extends Error {}

async function get(url: string, headers: Record<string, string>): Promise<Response> {
  const res = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (res.status === 404) return res;
  // Log status only: never the URL with tokens or the response body.
  if (!res.ok) throw new UpstreamError(`content upstream returned ${res.status}`);
  return res;
}

function byDateDesc(a: VipPostMeta, b: VipPostMeta) {
  return b.date.localeCompare(a.date);
}

function metaOnly(p: NonNullable<ReturnType<typeof parsePost>>): VipPostMeta {
  const { body: _body, ...meta } = p;
  return meta;
}

export function githubProvider(repo: string, token: string, ref = "main"): ContentProvider {
  const base = `https://api.github.com/repos/${repo}/contents`;
  const h = {
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "bls-website-vip",
  };
  const raw = { ...h, Accept: "application/vnd.github.raw+json" };

  async function file(slug: string) {
    if (!SLUG_RE.test(slug)) return null;
    const res = await get(`${base}/${POSTS_DIR}/${slug}.md?ref=${encodeURIComponent(ref)}`, raw);
    if (res.status === 404) return null;
    return parsePost(slug, await res.text());
  }

  return {
    name: "github",
    async listPosts() {
      const res = await get(`${base}/${POSTS_DIR}?ref=${encodeURIComponent(ref)}`, { ...h, Accept: "application/vnd.github+json" });
      if (res.status === 404) return [];
      const items = (await res.json()) as { name: string; type: string }[];
      const slugs = items.filter((i) => i.type === "file" && i.name.endsWith(".md")).map((i) => i.name.slice(0, -3));
      const posts = await Promise.all(slugs.slice(0, 100).map(file));
      return posts.filter((p): p is NonNullable<typeof p> => !!p).map(metaOnly).sort(byDateDesc);
    },
    getPost: file,
  };
}

export function gitlabProvider(project: string, token: string, ref = "main", host = "https://gitlab.com"): ContentProvider {
  const base = `${host.replace(/\/$/, "")}/api/v4/projects/${encodeURIComponent(project)}/repository`;
  const h = { "PRIVATE-TOKEN": token };

  async function file(slug: string) {
    if (!SLUG_RE.test(slug)) return null;
    const path = encodeURIComponent(`${POSTS_DIR}/${slug}.md`);
    const res = await get(`${base}/files/${path}/raw?ref=${encodeURIComponent(ref)}`, h);
    if (res.status === 404) return null;
    return parsePost(slug, await res.text());
  }

  return {
    name: "gitlab",
    async listPosts() {
      const res = await get(`${base}/tree?path=${POSTS_DIR}&ref=${encodeURIComponent(ref)}&per_page=100`, h);
      if (res.status === 404) return [];
      const items = (await res.json()) as { name: string; type: string }[];
      const slugs = items.filter((i) => i.type === "blob" && i.name.endsWith(".md")).map((i) => i.name.slice(0, -3));
      const posts = await Promise.all(slugs.map(file));
      return posts.filter((p): p is NonNullable<typeof p> => !!p).map(metaOnly).sort(byDateDesc);
    },
    getPost: file,
  };
}
