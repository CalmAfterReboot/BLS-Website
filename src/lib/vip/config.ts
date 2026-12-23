import "server-only";

// Members area configuration. Read from environment variables on the server.
// Every unknown or incomplete combination fails closed: the area is switched
// off (404) rather than opened up.
//
// Real mode needs only three secrets (set in Vercel): AUTH_SECRET,
// AUTH_GITHUB_ID and AUTH_GITHUB_SECRET, from a GitHub App that is installed
// on the private content repo only. Everything else has a safe default.

export type AuthMode = "demo" | "github";

export interface VipConfig {
  enabled: boolean;
  /** Why the area is off, for logs only. Never shown to visitors. */
  disabledReason?: string;
  authMode: AuthMode;
  /** Numeric GitHub user ids allowed in. Ids, not logins: a login can be renamed and re-registered. */
  ownerIds: string[];
  /** owner/name of the private repo that holds the content. */
  repo: string;
  /** Branch that is read and written. */
  ref: string;
}

/** Mihai's GitHub user id (CalmAfterReboot). Public, not a secret. */
const DEFAULT_OWNER_IDS = "61584576";
const DEFAULT_REPO = "CalmAfterReboot/bls-platform-private";
const REPO_RE = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/;
const REF_RE = /^[A-Za-z0-9._/-]{1,100}$/;

function off(reason: string): VipConfig {
  return { enabled: false, disabledReason: reason, authMode: "demo", ownerIds: [], repo: "", ref: "" };
}

export function getVipConfig(env: NodeJS.ProcessEnv = process.env): VipConfig {
  const isProduction = env.VERCEL_ENV === "production";
  const hasGithub = Boolean(env.AUTH_GITHUB_ID && env.AUTH_GITHUB_SECRET);

  // Default: GitHub sign-in when its credentials exist; otherwise off on
  // production and the clickable demo everywhere else (local, preview).
  const fallback = hasGithub ? "github" : isProduction ? "off" : "demo";
  const rawMode = env.VIP_AUTH_MODE?.trim().toLowerCase() || fallback;
  if (rawMode === "off") return off("members area is off (no GitHub App credentials on production)");
  if (rawMode !== "demo" && rawMode !== "github") return off(`unknown VIP_AUTH_MODE "${rawMode}"`);
  const authMode = rawMode as AuthMode;

  // Demo sign-in lets anyone in, so it only ever fronts in-memory sample content,
  // and never on production unless asked for explicitly.
  if (authMode === "demo" && isProduction && env.VIP_ALLOW_DEMO_IN_PRODUCTION !== "true") {
    return off("demo sign-in is not allowed on production");
  }

  if (authMode === "github") {
    if (!env.AUTH_SECRET || env.AUTH_SECRET.length < 32) return off("AUTH_SECRET missing or shorter than 32 characters");
    if (!hasGithub) return off("AUTH_GITHUB_ID / AUTH_GITHUB_SECRET not set");
  }

  const ownerIds = (env.VIP_OWNER_GITHUB_IDS ?? DEFAULT_OWNER_IDS)
    .split(",")
    .map((s) => s.trim())
    .filter((s) => /^\d{1,12}$/.test(s));
  if (authMode === "github" && ownerIds.length === 0) return off("VIP_OWNER_GITHUB_IDS has no valid ids");

  const repo = env.VIP_CONTENT_REPO?.trim() || DEFAULT_REPO;
  if (!REPO_RE.test(repo)) return off("VIP_CONTENT_REPO is not owner/name");
  const ref = env.VIP_CONTENT_REF?.trim() || "main";
  if (!REF_RE.test(ref) || ref.includes("..")) return off("VIP_CONTENT_REF is not a valid branch name");

  return { enabled: true, authMode, ownerIds, repo, ref };
}

/** Demo personas. Only the owner persona gets in. */
export const DEMO_PERSONAS = {
  owner: { id: "demo-owner", name: "Demo owner" },
  visitor: { id: "demo-visitor", name: "Demo visitor" },
} as const;

export function isOwner(cfg: VipConfig, userId: string | undefined | null): boolean {
  if (!cfg.enabled || !userId) return false;
  if (cfg.authMode === "demo") return userId === DEMO_PERSONAS.owner.id;
  return cfg.ownerIds.includes(userId);
}
