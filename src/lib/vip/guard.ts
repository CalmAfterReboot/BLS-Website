import "server-only";
import { notFound, redirect } from "next/navigation";
import type { Session } from "next-auth";
import { auth } from "@/auth";
import { getVipConfig, isAllowed, type VipConfig } from "./config";

export type MemberCheck =
  | { status: "member"; session: Session; cfg: VipConfig }
  | { status: "denied"; session: Session; cfg: VipConfig };

/**
 * Call at the top of every members-only page, layout and server action.
 * - Area switched off: 404 (the area does not exist).
 * - Not signed in: redirect to sign-in.
 * - Signed in but not on the allow-list: "denied" (render the denied state).
 */
export async function requireMember(callbackPath = "/vip"): Promise<MemberCheck> {
  const cfg = getVipConfig();
  if (!cfg.enabled) notFound();
  const session = await auth();
  if (!session?.user) {
    const safe = callbackPath.startsWith("/vip") ? callbackPath : "/vip";
    redirect(`/vip/sign-in?callbackUrl=${encodeURIComponent(safe)}`);
  }
  const ok = isAllowed(cfg, session.user.login, session.user.email);
  return { status: ok ? "member" : "denied", session, cfg };
}
