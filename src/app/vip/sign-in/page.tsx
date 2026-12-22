import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { auth } from "@/auth";
import { getVipConfig } from "@/lib/vip/config";
import { signInAction } from "@/components/vip/actions";
import { DemoBanner } from "@/components/vip/MemberChrome";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Members sign in", robots: { index: false, follow: false } };

const ERRORS: Record<string, string> = {
  AccessDenied: "That account can't sign in here.",
  Configuration: "Sign-in is not available right now.",
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const cfg = getVipConfig();
  if (!cfg.enabled) notFound();
  const sp = await searchParams;
  const callbackUrl = typeof sp.callbackUrl === "string" && /^\/vip(\/[A-Za-z0-9._\-/]*)?$/.test(sp.callbackUrl) && !sp.callbackUrl.includes("..") ? sp.callbackUrl : "/vip";
  if ((await auth())?.user) redirect(callbackUrl);
  const error = sp.error ? ERRORS[sp.error] ?? "Sign-in failed. Try again." : null;
  const provider = cfg.authMode === "github" ? "GitHub" : null;

  const btn = "w-full inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors";

  return (
    <div className="px-6 lg:px-8 pt-32 pb-24">
      <div className="mx-auto max-w-md">
        {cfg.authMode === "demo" && <DemoBanner />}
        <div className="rounded-lg border border-border bg-surface p-8">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent">
            <Lock size={18} aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-text">Members area</h1>
          <p className="mt-2 text-text-dim">
            Private design notes and study material. Only the site owner can sign in.
          </p>
          {error && <p role="alert" className="mt-4 rounded-md border border-status-blocker/40 bg-status-blocker/5 px-3 py-2 text-sm text-status-blocker">{error}</p>}

          <div className="mt-8 space-y-3">
            {provider ? (
              <form action={signInAction}>
                <input type="hidden" name="callbackUrl" value={callbackUrl} />
                <button type="submit" className={`${btn} bg-accent text-base hover:bg-accent-strong`}>Continue with {provider}</button>
              </form>
            ) : (
              <>
                <form action={signInAction}>
                  <input type="hidden" name="callbackUrl" value={callbackUrl} />
                  <input type="hidden" name="persona" value="owner" />
                  <button type="submit" className={`${btn} bg-accent text-base hover:bg-accent-strong`}>Sign in as demo owner</button>
                </form>
                <form action={signInAction}>
                  <input type="hidden" name="callbackUrl" value={callbackUrl} />
                  <input type="hidden" name="persona" value="visitor" />
                  <button type="submit" className={`${btn} border border-border text-text-dim hover:text-text hover:border-accent/50`}>Sign in as demo visitor (not the owner)</button>
                </form>
              </>
            )}
          </div>

          <p className="mt-8 flex items-start gap-2 text-xs text-text-mute">
            <ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            Sign-in uses a GitHub App that can reach one private repository and nothing else. Its access ends after 8 hours.
          </p>
        </div>
      </div>
    </div>
  );
}
