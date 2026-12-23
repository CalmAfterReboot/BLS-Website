// GitHub store: reads and writes one branch of one repo with the signed-in owner's
// GitHub App user token. Server-only in practice (it is imported only by store.ts).
import { isContentPath } from "./paths.ts";
import { ConflictError, NotSignedInError, type ContentStore } from "./types.ts";


const API = "https://api.github.com";

export function githubStore(repo: string, ref: string, token: string): ContentStore {
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "bls-website-members",
  };
  const enc = (p: string) => p.split("/").map(encodeURIComponent).join("/");

  async function gh(path: string, init?: RequestInit) {
    const res = await fetch(`${API}/repos/${repo}${path}`, { ...init, headers: { ...headers, ...(init?.headers ?? {}) }, cache: "no-store" });
    if (res.status === 401) throw new NotSignedInError("GitHub token rejected");
    return res;
  }

  return {
    kind: "github",
    async list() {
      const res = await gh(`/git/trees/${encodeURIComponent(ref)}?recursive=1`);
      if (!res.ok) throw new Error(`list failed: ${res.status}`);
      const body = (await res.json()) as { tree: { path: string; type: string }[] };
      return body.tree.filter((t) => t.type === "blob" && isContentPath(t.path)).map((t) => ({ path: t.path }));
    },
    async read(path) {
      const res = await gh(`/contents/${enc(path)}?ref=${encodeURIComponent(ref)}`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`read failed: ${res.status}`);
      const body = (await res.json()) as { type: string; content?: string; encoding?: string; sha: string; size: number };
      if (body.type !== "file" || body.encoding !== "base64" || !body.content) return null;
      return { path, sha: body.sha, content: Buffer.from(body.content, "base64").toString("utf8") };
    },
    async readBytes(path) {
      const res = await gh(`/contents/${enc(path)}?ref=${encodeURIComponent(ref)}`, { headers: { Accept: "application/vnd.github.raw+json" } });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`read failed: ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    },
    async write(path, content, sha, message) {
      const res = await gh(`/contents/${enc(path)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, content: Buffer.from(content, "utf8").toString("base64"), branch: ref, ...(sha ? { sha } : {}) }),
      });
      // 409: sha is stale. 422: sha missing for an existing file (a create that collided).
      if (res.status === 409 || res.status === 422) throw new ConflictError("changed since it was opened");
      if (!res.ok) throw new Error(`write failed: ${res.status}`);
      const body = (await res.json()) as { content: { sha: string } };
      return { sha: body.content.sha };
    },
    async remove(path, sha, message) {
      const res = await gh(`/contents/${enc(path)}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, sha, branch: ref }),
      });
      if (res.status === 409 || res.status === 422) throw new ConflictError("changed since it was opened");
      if (!res.ok && res.status !== 404) throw new Error(`delete failed: ${res.status}`);
    },
  };
}
