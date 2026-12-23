// Run records decide which parts show as proven. Only part, result and the
// date in the file name are used; anything else in a record is ignored.
import { test } from "node:test";
import assert from "node:assert/strict";
import { latestProofs, withProofs } from "../../src/lib/run-records.ts";

const RAW = "https://raw.githubusercontent.com/CalmAfterReboot/BLS-platform/main/docs/runs/";
const HTML = "https://github.com/CalmAfterReboot/BLS-platform/blob/main/docs/runs/";
const files: Record<string, string> = {
  "2027-01-10-gateway.md": "---\npart: gateway\nresult: pass\n---\nsecret host 10.0.0.1",
  "2027-02-01-gateway-again.md": "---\npart: gateway\nresult: pass\n---\n",
  "2027-01-12-talos.md": "---\npart: talos-cluster\nresult: fail\n---\n",
  "2027-01-13-two-parts.md": "---\npart: [gitops, not-a-part]\nresult: pass\n---\n",
  "2027-01-14-bad-yaml.md": "---\npart: [\n---\n",
  "notes.md": "---\npart: secrets\nresult: pass\n---\n",
};

function mockFetch(listingOk = true) {
  globalThis.fetch = (async (url: string) => {
    if (url.startsWith("https://api.github.com/")) {
      if (!listingOk) return new Response("not found", { status: 404 });
      const body = [
        ...Object.keys(files).map((n) => ({ name: n, type: "file", download_url: RAW + n, html_url: HTML + n })),
        { name: "2027-03-01-evil.md", type: "file", download_url: "https://evil.example/x.md", html_url: HTML + "x" },
      ];
      return new Response(JSON.stringify(body), { status: 200 });
    }
    const name = url.slice(RAW.length);
    return name in files ? new Response(files[name], { status: 200 }) : new Response("", { status: 404 });
  }) as typeof fetch;
}

const IDS = ["gateway", "talos-cluster", "gitops", "secrets"];

test("latest passing record per known part", async () => {
  mockFetch();
  const p = await latestProofs(IDS);
  assert.deepEqual(p.get("gateway"), { date: "2027-02-01", url: HTML + "2027-02-01-gateway-again.md" });
  assert.equal(p.get("gitops")?.date, "2027-01-13");
  assert.equal(p.has("talos-cluster"), false, "failed runs do not prove a part");
  assert.equal(p.has("secrets"), false, "file names must start with a date");
  assert.equal(p.has("not-a-part"), false, "unknown parts are ignored");
  assert.equal(p.size, 2);
});

test("no records folder yet means no proofs", async () => {
  mockFetch(false);
  assert.equal((await latestProofs(IDS)).size, 0);
});

test("a proof marks the part running and only adds the date and link", () => {
  const d = { id: "gateway", status: "planned" } as never;
  const [out] = withProofs([d], new Map([["gateway", { date: "2027-02-01", url: HTML + "a.md" }]])) as { status: string; proof: unknown }[];
  assert.equal(out.status, "running");
  assert.deepEqual(out.proof, { date: "2027-02-01", url: HTML + "a.md" });
});
