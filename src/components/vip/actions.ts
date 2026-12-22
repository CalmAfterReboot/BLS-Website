"use server";

import { signIn, signOut } from "@/auth";
import { getVipConfig } from "@/lib/vip/config";

// Server actions: Next checks the Origin header against the host on every
// action POST, and Auth.js adds its own CSRF token to the sign-in flow.

function safeCallback(raw: FormDataEntryValue | null): string {
  const s = typeof raw === "string" ? raw : "";
  // Only same-site paths inside the members area; no protocol-relative URLs.
  return /^\/vip(\/[A-Za-z0-9._\-/]*)?$/.test(s) && !s.includes("..") ? s : "/vip";
}

export async function signInAction(formData: FormData) {
  const cfg = getVipConfig();
  if (!cfg.enabled) return;
  const redirectTo = safeCallback(formData.get("callbackUrl"));
  if (cfg.authMode === "demo") {
    const persona = formData.get("persona") === "owner" ? "owner" : "visitor";
    await signIn("demo", { persona, redirectTo });
    return;
  }
  await signIn(cfg.authMode, { redirectTo });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/vip/sign-in" });
}
