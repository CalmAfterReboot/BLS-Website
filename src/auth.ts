import NextAuth, { type NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import { DEMO_PERSONAS, getVipConfig, isOwner } from "@/lib/vip/config";

// Auth.js for the members area. Stateless: the session is an encrypted JWT in
// an HttpOnly, SameSite=Lax cookie (Secure and __Secure- prefixed on HTTPS).
//
// Sign-in is through a GitHub App, not an OAuth App. The user token it issues
// can reach only the repositories the App is installed on (the private
// content repo), with only the permissions the App was given (Contents), and
// it expires after 8 hours. That token is kept inside the encrypted cookie and
// read on the server only (see lib/vip/token.ts); it is never put in the
// session object, which /api/auth/session would hand to the browser.

const cfg = getVipConfig();

// Demo mode only ever fronts in-memory sample content, so a fixed fallback
// secret is tolerable there. GitHub mode refuses to start without AUTH_SECRET.
const DEMO_FALLBACK_SECRET = "bls-vip-demo-only-not-a-secret-0000000000";

function providers(): NextAuthConfig["providers"] {
  if (!cfg.enabled) return [];
  if (cfg.authMode === "github") return [GitHub({})];
  return [
    Credentials({
      id: "demo",
      name: "Demo",
      credentials: { persona: { type: "text" } },
      authorize: async (input) => {
        const p = input?.persona === "owner" ? DEMO_PERSONAS.owner : DEMO_PERSONAS.visitor;
        return { id: p.id, name: p.name };
      },
    }),
  ];
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET || (cfg.enabled && cfg.authMode === "demo" ? DEMO_FALLBACK_SECRET : undefined),
  providers: providers(),
  // 8 hours, the lifetime of a GitHub App user token. No silent refresh: sign in again.
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/vip/sign-in", error: "/vip/sign-in" },
  callbacks: {
    // Refuse anyone who is not the owner at sign-in, so no session or token is
    // ever issued to them. Pages and the API still check again on every request.
    signIn({ account, profile, user }) {
      if (account?.provider === "github") return isOwner(cfg, profile?.id != null ? String(profile.id) : null);
      if (account?.provider === "demo") return true; // demo visitor gets a session to show the denied state
      return false;
    },
    jwt({ token, account, profile, user }) {
      if (account?.provider === "github" && profile) {
        token.uid = String(profile.id);
        token.login = (profile.login as string | undefined) ?? null;
        token.gh = account.access_token ?? null;
        token.ghExp = account.expires_at ?? null;
      } else if (account?.provider === "demo" && user?.id) {
        token.uid = user.id;
        token.login = user.id;
      }
      return token;
    },
    session({ session, token }) {
      // Only identity goes into the session. Never the GitHub token.
      return {
        ...session,
        user: {
          name: session.user?.name ?? null,
          image: session.user?.image ?? null,
          email: null,
          id: (token.uid as string | undefined) ?? "",
          login: (token.login as string | null | undefined) ?? null,
        },
      };
    },
  },
});

declare module "next-auth" {
  interface Session {
    user: { id: string; name?: string | null; email?: string | null; image?: string | null; login: string | null };
  }
}
