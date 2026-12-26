// Unit tests for config (fails closed) and path rules. Run with --conditions=react-server.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { clipKey } from "../../src/lib/vip/content/clips.ts";
import { lessonFile, parseExercise } from "../../src/lib/vip/content/exercise.ts";
import { runnerOrigin } from "../../src/lib/vip/runner.mjs";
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

test("reading order: README first, numeric, and Next crosses from one step to the next", async () => {
  const { sortPaths, neighbours } = await import("../../src/lib/vip/content/tree.ts");
  const all = [
    "course/steps/02-hosts/01-a.md",
    "course/steps/01-holes/10-z.md",
    "course/steps/01-holes/02-b.md",
    "course/README.md",
    "design/README.md",
  ];
  assert.deepEqual(sortPaths(all.filter((p) => p.startsWith("course/"))), [
    "course/README.md",
    "course/steps/01-holes/02-b.md",
    "course/steps/01-holes/10-z.md",
    "course/steps/02-hosts/01-a.md",
  ]);
  const n = neighbours(all, "course/steps/01-holes/10-z.md");
  assert.equal(n.next, "course/steps/02-hosts/01-a.md");
  assert.equal(n.prev, "course/steps/01-holes/02-b.md");
  assert.deepEqual(n.siblings, ["course/steps/01-holes/02-b.md", "course/steps/01-holes/10-z.md"]);
  assert.equal(neighbours(all, "design/README.md").next, null);
});

test("front matter: lists of sources are read, bad YAML and unsafe links are dropped", async () => {
  const { splitFrontMatter, courseTitles } = await import("../../src/lib/vip/content/tree.ts");
  const doc = "---\ntitle: T\nhours: 1.5\nvalidated:\n  - lint passes\nsources:\n  - title: Docs\n    url: https://example.com/x\n    kind: video\n    checked: 2026-12-22\n  - title: Bad\n    url: javascript:alert(1)\n---\n## Goal\n";
  const { front, body } = splitFrontMatter(doc);
  assert.equal(front.title, "T");
  assert.equal(front.hours, "1.5");
  assert.deepEqual(front.checks, ["lint passes"]);
  assert.equal(front.sources.length, 2);
  assert.equal(front.sources[0].checked, "2026-12-22");
  assert.equal(front.sources[0].kind, "video");
  assert.equal(front.sources[1].url, undefined);
  assert.equal(body, "## Goal\n");
  const bad = splitFrontMatter("---\n: [\n---\nbody");
  assert.equal(bad.body, "body");
  assert.deepEqual(bad.front.sources, []);
  const t = courseTitles(JSON.stringify({ steps: [{ id: "01-x", title: "Step 1", lessons: [{ title: "L", path: "steps/01-x/01-l.md" }] }] }));
  assert.equal(t["course/steps/01-x"], "Step 1");
  assert.equal(t["course/steps/01-x/01-l.md"], "L");
  assert.deepEqual(courseTitles("not json"), {});
});

test("folder view skips a folder that holds only folders", async () => {
  const { folderView } = await import("../../src/lib/vip/content/tree.ts");
  const v = folderView(["course/README.md", "course/steps/01-a/01.md", "course/steps/02-b/01.md", "course/steps/02-b/02.md"], "course");
  assert.deepEqual(v.files.map((f) => f.path), ["course/README.md"]);
  assert.deepEqual(v.folders.map((f) => [f.path, f.count]), [["course/steps/01-a", 1], ["course/steps/02-b", 2]]);
});

test("resource check labels read plainly", async () => {
  const { checkedLabel } = await import("../../src/lib/vip/content/tree.ts");
  assert.equal(checkedLabel("2026-12-23"), "Link checked 2026-12-23");
  assert.equal(checkedLabel("2026-12-23 (link confirmed, page not re-read)"), "Checked 2026-12-23: link confirmed, page not re-read");
  assert.equal(checkedLabel("your copy"), "Your own copy");
  assert.match(checkedLabel("not opened (site not reachable)") ?? "", /^Not checked yet/);
  assert.equal(checkedLabel(undefined), null);
});

test("the page and the audio script name a clip the same way", async () => {
  const hash = createHash("sha256").update("bf_isabella\nHello there.").digest("hex").slice(0, 32);
  assert.equal(await clipKey("bf_isabella", "Hello there."), hash);
});

const lesson = "Intro.\n\n`internal/a/a.go`:\n\n```go\npackage a\n```\n\n`internal/a/a_test.go`:\n\n```go\npackage a\n\n// test\n```\n";
test("an exercise takes its code from the lesson", () => {
  const e = parseExercise({ title: "T", files: ["internal/a/a.go", "internal/a/a_test.go"], edit: ["internal/a/a.go"] }, lesson);
  assert.deepEqual(e?.files, [{ name: "a.go", code: "package a\n", editable: true }, { name: "a_test.go", code: "package a\n\n// test\n", editable: false }]);
});
test("a file the lesson does not have, or a bad definition, gives no exercise", () => {
  assert.equal(lessonFile(lesson, "internal/a/missing.go"), null);
  assert.equal(parseExercise({ title: "T", files: ["internal/a/missing.go"], edit: [] }, lesson), null);
  assert.equal(parseExercise({ title: "T", files: "a.go", edit: [] }, lesson), null);
  assert.equal(parseExercise(null, lesson), null);
});
test("the runner address must be https, or on this machine", () => {
  assert.equal(runnerOrigin("https://runner.example/path"), "https://runner.example");
  assert.equal(runnerOrigin("http://127.0.0.1:4601"), "http://127.0.0.1:4601");
  assert.equal(runnerOrigin("http://runner.example"), "");
  assert.equal(runnerOrigin("not a url"), "");
  assert.equal(runnerOrigin(undefined), "");
});
