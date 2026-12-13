// Unit tests for the fail-closed members-area config.
// Run: node --conditions=react-server --test tests/vip/config.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { getVipConfig, isAllowed } from "../../src/lib/vip/config.ts";

const env = (e: Record<string, string>) => e as unknown as NodeJS.ProcessEnv;
const real = {
  VIP_AUTH_MODE: "github",
  AUTH_SECRET: "x".repeat(32),
  AUTH_GITHUB_ID: "id",
  AUTH_GITHUB_SECRET: "secret",
  VIP_CONTENT_SOURCE: "github",
  VIP_CONTENT_REPO: "owner/private-content",
  VIP_CONTENT_TOKEN: "token",
  VIP_ALLOWED_USERS: "Alice, bob@example.com",
};

test("unset on production means off", () => {
  assert.equal(getVipConfig(env({ VERCEL_ENV: "production" })).enabled, false);
});

test("unset on preview means demo with mock content", () => {
  const c = getVipConfig(env({ VERCEL_ENV: "preview" }));
  assert.equal(c.enabled, true);
  assert.equal(c.authMode, "demo");
  assert.equal(c.contentSource, "mock");
});

test("demo sign-in can never front real content", () => {
  assert.equal(getVipConfig(env({ VIP_AUTH_MODE: "demo", VIP_CONTENT_SOURCE: "github", VIP_CONTENT_REPO: "a/b", VIP_CONTENT_TOKEN: "t" })).enabled, false);
});

test("demo on production needs an explicit opt-in", () => {
  assert.equal(getVipConfig(env({ VERCEL_ENV: "production", VIP_AUTH_MODE: "demo" })).enabled, false);
  assert.equal(getVipConfig(env({ VERCEL_ENV: "production", VIP_AUTH_MODE: "demo", VIP_ALLOW_DEMO_IN_PRODUCTION: "true" })).enabled, true);
});

test("unknown values fail closed", () => {
  assert.equal(getVipConfig(env({ VIP_AUTH_MODE: "google" })).enabled, false);
  assert.equal(getVipConfig(env({ VIP_CONTENT_SOURCE: "s3" })).enabled, false);
});

test("real mode needs every secret and a non-empty allow-list", () => {
  assert.equal(getVipConfig(env(real)).enabled, true);
  for (const k of ["AUTH_SECRET", "AUTH_GITHUB_ID", "AUTH_GITHUB_SECRET", "VIP_CONTENT_TOKEN", "VIP_CONTENT_REPO", "VIP_ALLOWED_USERS"]) {
    const e = { ...real } as Record<string, string>;
    delete e[k];
    assert.equal(getVipConfig(env(e)).enabled, false, `missing ${k} should disable`);
  }
});

test("allow-list matches login or email, case-insensitive", () => {
  const c = getVipConfig(env(real));
  assert.equal(isAllowed(c, "alice"), true);
  assert.equal(isAllowed(c, "someone", "BOB@example.com"), true);
  assert.equal(isAllowed(c, "mallory", "m@example.com"), false);
  assert.equal(isAllowed(c, null), false);
});

test("demo allow-list only admits the demo member", () => {
  const c = getVipConfig(env({}));
  assert.equal(isAllowed(c, "demo-member"), true);
  assert.equal(isAllowed(c, "demo-visitor"), false);
});
