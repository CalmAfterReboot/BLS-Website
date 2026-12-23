import "server-only";
import { notFound, redirect } from "next/navigation";
import type { Session } from "next-auth";
import { auth } from "@/auth";
import { getVipConfig, isOwner, type VipConfig } from "./config";

export type OwnerCheck =
  | { status: "owner"; session: Session; cfg: VipConfig }
  | { status: "denied"; session: Session; cfg: VipConfig };

const SAFE_PATH = /^\/vip(\/[A-Za-z0-9._\-/]*)?$/;

/**
 * Call at the top of every members-only page and layout.
 * - Area switched off: 404 (the area does not exist).
 * - Not signed in: redirect to sign-in.
 * - Signed in but not the owner: "denied" (render the denied state, no content).
 */
export async function requireOwner(callbackPath = "/vip"): Promise<OwnerCheck> {
  const cfg = getVipConfig();
  if (!cfg.enabled) notFound();
  const session = await auth();
  if (!session?.user) {
    const safe = SAFE_PATH.test(callbackPath) && !callbackPath.includes("..") ? callbackPath : "/vip";
    redirect(`/vip/sign-in?callbackUrl=${encodeURIComponent(safe)}`);
  }
  return { status: isOwner(cfg, session.user.id) ? "owner" : "denied", session, cfg };
}

/** Same check for API routes: returns an HTTP status to send, or null when the caller is the owner. */
export async function ownerApiStatus(): Promise<{ status: number } | { status: null; cfg: VipConfig }> {
  const cfg = getVipConfig();
  if (!cfg.enabled) return { status: 404 };
  const session = await auth();
  if (!session?.user) return { status: 401 };
  if (!isOwner(cfg, session.user.id)) return { status: 403 };
  return { status: null, cfg };
}
