// Unit tests for config (fails closed) and path rules. Run with --conditions=react-server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { getVipConfig, isOwner } from "../../src/lib/vip/config.ts";
import { isContentPath, isFolderPath, resolveLink, segmentsToPath, fileNameFromTitle } from "../../src/lib/vip/content/paths.ts";

const S = "x".repeat(40);
const gh = { AUTH_SECRET: S, AUTH_GITHUB_ID: "Iv1.abc", AUTH_GITHUB_SECRET: "s" };

test("production with nothing set is off", () => {
  assert.equal(getVipConfig({ VERCEL_ENV: "production" } as NodeJS.ProcessEnv).enabled, false);
});
test("preview with nothing set is the demo", () => {
  const c = getVipConfig({ VERCEL_ENV: "preview" } as NodeJS.ProcessEnv);
  assert.equal(c.enabled, true);
  assert.equal(c.authMode, "demo");
});
test("demo is refused on production unless explicitly allowed", () => {
  assert.equal(getVipConfig({ VERCEL_ENV: "production", VIP_AUTH_MODE: "demo" } as NodeJS.ProcessEnv).enabled, false);
});
test("production with the three secrets turns on GitHub mode with safe defaults", () => {
  const c = getVipConfig({ VERCEL_ENV: "production", ...gh } as NodeJS.ProcessEnv);
  assert.equal(c.enabled, true);
  assert.equal(c.authMode, "github");
  assert.deepEqual(c.ownerIds, ["61584576"]);
  assert.equal(c.repo, "CalmAfterReboot/bls-platform-private");
  assert.equal(c.ref, "main");
});
test("short AUTH_SECRET, missing app secret, bad repo or bad owner ids switch it off", () => {
  const p = { VERCEL_ENV: "production" };
  assert.equal(getVipConfig({ ...p, ...gh, AUTH_SECRET: "short" } as NodeJS.ProcessEnv).enabled, false);
  assert.equal(getVipConfig({ ...p, VIP_AUTH_MODE: "github", AUTH_SECRET: S, AUTH_GITHUB_ID: "x" } as NodeJS.ProcessEnv).enabled, false);
  assert.equal(getVipConfig({ ...p, ...gh, VIP_CONTENT_REPO: "../x" } as NodeJS.ProcessEnv).enabled, false);
  assert.equal(getVipConfig({ ...p, ...gh, VIP_OWNER_GITHUB_IDS: "CalmAfterReboot" } as NodeJS.ProcessEnv).enabled, false);
  assert.equal(getVipConfig({ ...p, ...gh, VIP_CONTENT_REF: "a/../b" } as NodeJS.ProcessEnv).enabled, false);
});
test("only the owner id is allowed; logins are not ids", () => {
  const c = getVipConfig({ VERCEL_ENV: "production", ...gh } as NodeJS.ProcessEnv);
  assert.equal(isOwner(c, "61584576"), true);
  assert.equal(isOwner(c, "CalmAfterReboot"), false);
  assert.equal(isOwner(c, "1"), false);
  assert.equal(isOwner(c, null), false);
});
test("content paths: only safe .md files", () => {
  for (const ok of ["README.md", "design/07-proof.md", "course/steps/01-x/02-y.md"]) assert.ok(isContentPath(ok), ok);
  for (const bad of ["", "/a.md", "../a.md", "a/../b.md", ".github/x.md", "a/.x.md", "a.js", "a//b.md", "a\\b.md", "a b.md", "x".repeat(201) + ".md"])
    assert.ok(!isContentPath(bad), bad);
  assert.ok(isFolderPath("") && isFolderPath("design") && !isFolderPath("../x") && !isFolderPath(".git"));
  assert.equal(segmentsToPath(["design", "07-proof"]), "design/07-proof.md");
  assert.equal(segmentsToPath(["..", "x"]), null);
});
test("relative Markdown links resolve to the reader", () => {
  assert.equal(resolveLink("design/01-a.md", "07-proof.md#proof"), "/vip/read/design/07-proof#proof");
  assert.equal(resolveLink("design/01-a.md", "../defence/00-how.md"), "/vip/read/defence/00-how");
  assert.equal(resolveLink("design/01-a.md", "https://example.com/x.md"), "https://example.com/x.md");
  assert.equal(resolveLink("design/01-a.md", "#anchor"), "#anchor");
  assert.equal(resolveLink("design/01-a.md", "../../../etc.md"), "/vip/read/etc");
});
test("file names from titles", () => {
  assert.equal(fileNameFromTitle("34 Notes on PIM!"), "34-notes-on-pim.md");
  assert.equal(fileNameFromTitle("../.."), "");
});

test("GitHub store: reads, writes base64 UTF-8 with the sha, maps conflicts, sends the user token", async () => {
  const { githubStore } = await import("../../src/lib/vip/content/github.ts");
  const { ConflictError } = await import("../../src/lib/vip/content/types.ts");
  const calls: { url: string; init: RequestInit }[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (url.includes("/git/trees/")) return Response.json({ tree: [{ path: "a.md", type: "blob" }, { path: "x.js", type: "blob" }, { path: "../b.md", type: "blob" }, { path: "d", type: "tree" }] });
    if (init?.method === "PUT") {
      const b = JSON.parse(String(init.body));
      if (b.sha === "old") return new Response("{}", { status: 409 });
      return Response.json({ content: { sha: "new" } });
    }
    return Response.json({ type: "file", encoding: "base64", content: Buffer.from("# Café ✓", "utf8").toString("base64"), sha: "s1", size: 9 });
  }) as typeof fetch;
  try {
    const s = githubStore("CalmAfterReboot/bls-platform-private", "main", "ghu_TEST");
    assert.deepEqual(await s.list(), [{ path: "a.md" }]);
    const doc = await s.read("design/a b.md");
    assert.equal(doc?.content, "# Café ✓");
    assert.equal(doc?.sha, "s1");
    assert.match(calls[1].url, /\/repos\/CalmAfterReboot\/bls-platform-private\/contents\/design\/a%20b\.md\?ref=main$/);
    assert.equal((calls[1].init.headers as Record<string, string>).Authorization, "Bearer ghu_TEST");
    assert.deepEqual(await s.write("a.md", "ü", "s1", "m"), { sha: "new" });
    const sent = JSON.parse(String(calls[2].init.body));
    assert.equal(Buffer.from(sent.content, "base64").toString("utf8"), "ü");
    assert.equal(sent.sha, "s1");
    assert.equal(sent.branch, "main");
    await assert.rejects(s.write("a.md", "x", "old", "m"), ConflictError);
    for (const c of calls) assert.equal(c.init.cache, "no-store");
  } finally {
    globalThis.fetch = realFetch;
  }
});
