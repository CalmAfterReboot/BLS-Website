import "server-only";

// Members area ("VIP") configuration. Everything is read from environment
// variables on the server, and every unknown or incomplete combination fails
// closed: the area is switched off rather than opened up.

export type AuthMode = "demo" | "github" | "gitlab";
export type ContentSource = "mock" | "github" | "gitlab";

export interface VipConfig {
  enabled: boolean;
  /** Why the area is off, for logs only. Never shown to visitors. */
  disabledReason?: string;
  authMode: AuthMode;
  contentSource: ContentSource;
  /** Lower-cased GitHub/GitLab usernames or emails allowed in. */
  allowList: string[];
}

const AUTH_MODES: AuthMode[] = ["demo", "github", "gitlab"];
const SOURCES: ContentSource[] = ["mock", "github", "gitlab"];

function off(reason: string): VipConfig {
  return { enabled: false, disabledReason: reason, authMode: "demo", contentSource: "mock", allowList: [] };
}

export function getVipConfig(env: NodeJS.ProcessEnv = process.env): VipConfig {
  const isProduction = env.VERCEL_ENV === "production";

  // Unset on production means off. Unset anywhere else (local, preview)
  // means the clickable demo with fake content.
  const rawMode = env.VIP_AUTH_MODE?.trim().toLowerCase() || (isProduction ? "off" : "demo");
  if (rawMode === "off") return off("VIP_AUTH_MODE is off or unset on production");
  if (!AUTH_MODES.includes(rawMode as AuthMode)) return off(`unknown VIP_AUTH_MODE "${rawMode}"`);
  const authMode = rawMode as AuthMode;

  const rawSource = env.VIP_CONTENT_SOURCE?.trim().toLowerCase() || "mock";
  if (!SOURCES.includes(rawSource as ContentSource)) return off(`unknown VIP_CONTENT_SOURCE "${rawSource}"`);
  const contentSource = rawSource as ContentSource;

  // Demo sign-in lets anyone in, so it may only ever front fake content.
  if (authMode === "demo" && contentSource !== "mock") {
    return off("demo sign-in cannot be combined with a real content source");
  }
  // Demo on production is allowed only when asked for explicitly.
  if (authMode === "demo" && isProduction && env.VIP_ALLOW_DEMO_IN_PRODUCTION !== "true") {
    return off("demo sign-in is not allowed on production");
  }

  if (authMode !== "demo") {
    if (!env.AUTH_SECRET) return off("AUTH_SECRET is not set");
    const idVar = authMode === "github" ? "AUTH_GITHUB_ID" : "AUTH_GITLAB_ID";
    const secretVar = authMode === "github" ? "AUTH_GITHUB_SECRET" : "AUTH_GITLAB_SECRET";
    if (!env[idVar] || !env[secretVar]) return off(`${idVar} / ${secretVar} not set`);
  }
  if (contentSource !== "mock") {
    if (!env.VIP_CONTENT_TOKEN || !env.VIP_CONTENT_REPO) return off("VIP_CONTENT_TOKEN / VIP_CONTENT_REPO not set");
  }

  const allowList = (env.VIP_ALLOWED_USERS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (authMode !== "demo" && allowList.length === 0) return off("VIP_ALLOWED_USERS is empty");

  return { enabled: true, authMode, contentSource, allowList };
}

/** Demo personas. Only the member is on the demo allow-list. */
export const DEMO_PERSONAS = {
  member: { id: "demo-member", name: "Demo member", login: "demo-member" },
  visitor: { id: "demo-visitor", name: "Demo visitor", login: "demo-visitor" },
} as const;

export function isAllowed(cfg: VipConfig, login: string | undefined | null, email?: string | null): boolean {
  if (!cfg.enabled || !login) return false;
  if (cfg.authMode === "demo") return login === DEMO_PERSONAS.member.login;
  const candidates = [login, email].filter(Boolean).map((s) => s!.toLowerCase());
  return candidates.some((c) => cfg.allowList.includes(c));
}
