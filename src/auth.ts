import NextAuth, { type NextAuthConfig } from "next-auth";
import GitHub from "next-auth/providers/github";
import GitLab from "next-auth/providers/gitlab";
import Credentials from "next-auth/providers/credentials";
import { DEMO_PERSONAS, getVipConfig } from "@/lib/vip/config";

// Auth.js for the members area. Stateless: the session is an encrypted JWT in
// an httpOnly, SameSite=Lax cookie (Secure and __Secure- prefixed on HTTPS).
// Sign-in and sign-out are POSTs guarded by Auth.js's double-submit CSRF token.

const cfg = getVipConfig();

// Demo mode only ever fronts fake content (enforced in getVipConfig), so a
// fixed fallback secret is tolerable there. Real modes refuse to start
// without AUTH_SECRET.
const DEMO_FALLBACK_SECRET = "bls-vip-demo-only-not-a-secret-0000000000";

function providers(): NextAuthConfig["providers"] {
  if (!cfg.enabled) return [];
  switch (cfg.authMode) {
    case "github":
      // Minimal scope: identity only. No repo access is requested.
      return [GitHub({ authorization: { params: { scope: "read:user user:email" } } })];
    case "gitlab":
      return [GitLab({ authorization: { params: { scope: "read_user" } } })];
    case "demo":
      return [
        Credentials({
          id: "demo",
          name: "Demo",
          credentials: { persona: { type: "text" } },
          authorize: async (input) => {
            const key = input?.persona === "member" ? "member" : "visitor";
            const p = DEMO_PERSONAS[key];
            return { id: p.id, name: p.name, email: `${p.login}@example.invalid` };
          },
        }),
      ];
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: process.env.AUTH_SECRET || (cfg.enabled && cfg.authMode === "demo" ? DEMO_FALLBACK_SECRET : undefined),
  providers: providers(),
  session: { strategy: "jwt", maxAge: 8 * 60 * 60, updateAge: 60 * 60 },
  pages: { signIn: "/vip/sign-in", error: "/vip/sign-in" },
  callbacks: {
    jwt({ token, profile, user, account }) {
      // Capture the stable login handle once, at sign-in.
      if (account && profile) {
        token.login = (profile.login ?? profile.username ?? null) as string | null;
      } else if (account?.provider === "demo" && user?.id) {
        token.login = user.id;
      }
      return token;
    },
    session({ session, token }) {
      return { ...session, user: { ...session.user, login: (token.login as string | null) ?? null } };
    },
  },
});

declare module "next-auth" {
  interface Session {
    user: { name?: string | null; email?: string | null; image?: string | null; login: string | null };
  }
}
