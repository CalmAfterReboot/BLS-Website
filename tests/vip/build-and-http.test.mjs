// Integration tests for the members area. Needs a finished `next build`.
// Starts `next start` in demo mode and checks:
//  - logged-out requests are redirected, never served content
//  - the demo visitor gets the access-denied state, the demo member gets content
//  - no members-only content is in the static build output
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const MARKER = "VIP-SAMPLE-CONTENT-7f3a";
const PORT = 3100 + Math.floor(Math.random() * 500);
const BASE = `http://127.0.0.1:${PORT}`;
let server;

before(async () => {
  server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    env: { ...process.env, VIP_AUTH_MODE: "demo", AUTH_TRUST_HOST: "true", VERCEL_ENV: "preview", NODE_ENV: "production" },
    stdio: "ignore",
    detached: true,
  });
  for (let i = 0; i < 60; i++) {
    try { await fetch(`${BASE}/`); return; } catch { await new Promise((r) => setTimeout(r, 500)); }
  }
  throw new Error("server did not start");
});

after(() => { try { process.kill(-server.pid); } catch {} });

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    e.isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
}

test("no members-only content in static or prerendered output", () => {
  const files = [
    ...walk(".next/static"),
    ...walk(".next/server/app").filter((f) => /\.(html|rsc|body|meta)$/.test(f)),
  ];
  assert.ok(files.length > 0, "build output missing; run next build first");
  const leaks = files.filter((f) => fs.readFileSync(f, "utf8").includes(MARKER));
  assert.deepEqual(leaks, []);
  const prerenderedVip = walk(".next/server/app/vip").filter((f) => /\.(html|rsc)$/.test(f));
  assert.deepEqual(prerenderedVip, [], "member pages must not be prerendered");
});

for (const p of ["/vip", "/vip/read/README", "/vip/read/design/01-overview", "/vip/edit/design/01-overview", "/vip/new", "/vip/tools", "/vip/tools/cidr"]) {
  test(`logged out: ${p} redirects to sign-in without content`, async () => {
    const res = await fetch(BASE + p, { redirect: "manual" });
    assert.ok([302, 303, 307, 308].includes(res.status), `got ${res.status}`);
    assert.match(res.headers.get("location") ?? "", /\/vip\/sign-in/);
    assert.ok(!(await res.text()).includes(MARKER));
  });
}

test("logged out: forged session cookie still gets no content", async () => {
  const res = await fetch(`${BASE}/vip`, { redirect: "manual", headers: { cookie: "authjs.session-token=forged" } });
  assert.ok(!(await res.text()).includes(MARKER));
  assert.ok([302, 303, 307, 308].includes(res.status), `got ${res.status}`);
});

async function signIn(persona) {
  const csrfRes = await fetch(`${BASE}/api/auth/csrf`);
  const { csrfToken } = await csrfRes.json();
  const jar = csrfRes.headers.getSetCookie().map((c) => c.split(";")[0]);
  const res = await fetch(`${BASE}/api/auth/callback/demo`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: jar.join("; ") },
    body: new URLSearchParams({ csrfToken, persona, callbackUrl: "/vip" }),
  });
  jar.push(...res.headers.getSetCookie().map((c) => c.split(";")[0]));
  assert.ok(jar.some((c) => c.startsWith("authjs.session-token=")), "no session cookie issued");
  return jar.join("; ");
}

test("sign-in without a CSRF token is rejected", async () => {
  const res = await fetch(`${BASE}/api/auth/callback/demo`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ persona: "owner" }),
  });
  assert.ok(!res.headers.getSetCookie().some((c) => c.startsWith("authjs.session-token=")));
});

test("demo visitor sees access denied, not content", async () => {
  const cookie = await signIn("visitor");
  const res = await fetch(`${BASE}/vip/read/design/01-overview`, { headers: { cookie } });
  const html = await res.text();
  assert.match(html, /No access yet/);
  assert.ok(!html.includes(MARKER));
});

test("demo owner sees content, served private and no-store", async () => {
  const cookie = await signIn("owner");
  const res = await fetch(`${BASE}/vip/read/design/01-overview`, { headers: { cookie } });
  assert.equal(res.status, 200);
  assert.ok((await res.text()).includes(MARKER));
  assert.match(res.headers.get("cache-control") ?? "", /no-store/);
  assert.match(res.headers.get("x-robots-tag") ?? "", /noindex/);
  assert.match(res.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
});

test("session cookie is httpOnly and SameSite=Lax", async () => {
  const csrfRes = await fetch(`${BASE}/api/auth/csrf`);
  const { csrfToken } = await csrfRes.json();
  const jar = csrfRes.headers.getSetCookie().map((c) => c.split(";")[0]);
  const res = await fetch(`${BASE}/api/auth/callback/demo`, {
    method: "POST", redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: jar.join("; ") },
    body: new URLSearchParams({ csrfToken, persona: "owner" }),
  });
  const session = res.headers.getSetCookie().find((c) => c.startsWith("authjs.session-token="));
  assert.ok(session);
  assert.match(session, /HttpOnly/i);
  assert.match(session, /SameSite=Lax/i);
});

test("auth endpoint is rate limited", async () => {
  let limited = false;
  for (let i = 0; i < 15; i++) {
    const r = await fetch(`${BASE}/api/auth/callback/demo`, { method: "POST", redirect: "manual", headers: { "x-real-ip": "203.0.113.9" } });
    if (r.status === 429) { limited = true; break; }
  }
  assert.ok(limited);
});

// ------------------------------------------------------------- writes ----

const ORIGIN = { origin: BASE, "content-type": "application/json" };
const put = (cookie, body, extra = {}) =>
  fetch(`${BASE}/api/vip/content`, { method: "PUT", headers: { ...ORIGIN, ...(cookie ? { cookie } : {}), ...extra }, body: JSON.stringify(body) });

test("write API: no session gets 401 and nothing is written", async () => {
  const res = await put(null, { path: "design/01-overview.md", content: "x", sha: null });
  assert.equal(res.status, 401);
});

test("write API: forged cookie gets 401", async () => {
  const res = await put("authjs.session-token=forged", { path: "design/01-overview.md", content: "x", sha: null });
  assert.equal(res.status, 401);
});

test("write API: signed-in visitor (not the owner) gets 403", async () => {
  const cookie = await signIn("visitor");
  const res = await put(cookie, { path: "notes/pwned.md", content: "x", sha: null });
  assert.equal(res.status, 403);
});

test("write API: cross-site origin and non-JSON bodies are refused", async () => {
  const cookie = await signIn("owner");
  const cross = await put(cookie, { path: "notes/a.md", content: "x", sha: null }, { origin: "https://evil.example" });
  assert.equal(cross.status, 403);
  const form = await fetch(`${BASE}/api/vip/content`, { method: "PUT", headers: { origin: BASE, cookie, "content-type": "text/plain" }, body: "{}" });
  assert.equal(form.status, 415);
});

test("write API: unsafe paths are refused", async () => {
  const cookie = await signIn("owner");
  for (const path of ["../etc/passwd.md", "/abs.md", ".github/workflows/x.md", "notes/script.js", "a/../b.md", "notes/.hidden.md"]) {
    const res = await put(cookie, { path, content: "x", sha: null });
    assert.equal(res.status, 400, path);
  }
});

test("write API: owner creates, edits, hits a conflict on a stale version, then deletes", async () => {
  const cookie = await signIn("owner");
  const path = `notes/test-${Date.now()}.md`;
  const created = await put(cookie, { path, content: "# One\n", sha: null });
  assert.equal(created.status, 200);
  const { sha: v1 } = await created.json();

  const again = await put(cookie, { path, content: "# dupe\n", sha: null });
  assert.equal(again.status, 409, "creating over an existing page must conflict");

  const edited = await put(cookie, { path, content: "# Two\n", sha: v1 });
  assert.equal(edited.status, 200);
  const { sha: v2 } = await edited.json();

  const stale = await put(cookie, { path, content: "# Stale\n", sha: v1 });
  assert.equal(stale.status, 409);

  const page = await fetch(`${BASE}/vip/read/${path.replace(/\.md$/, "")}`, { headers: { cookie } });
  assert.match(await page.text(), />Two</);

  const del = await fetch(`${BASE}/api/vip/content`, { method: "DELETE", headers: { ...ORIGIN, cookie }, body: JSON.stringify({ path, sha: v2 }) });
  assert.equal(del.status, 200);
  const gone = await fetch(`${BASE}/vip/read/${path.replace(/\.md$/, "")}`, { headers: { cookie } });
  assert.equal(gone.status, 404);
});

test("session endpoint never exposes a provider token", async () => {
  const cookie = await signIn("owner");
  const res = await fetch(`${BASE}/api/auth/session`, { headers: { cookie } });
  const body = await res.json();
  assert.equal(body.user.id, "demo-owner");
  assert.ok(!JSON.stringify(body).match(/"(gh|accessToken|access_token|token)"/));
});
