# Members area (`/vip`)

A members-only section whose **code** lives in this public repo and whose
**content** lives in a separate private repo, fetched on the server at request
time. Nothing private is committed here or baked into the build.

```
visitor ──► /vip (middleware: rate limit, no-cookie redirect, no-store)
              │
              ▼
        requireMember()  ── Auth.js session (encrypted JWT cookie)
              │              + allow-list (VIP_ALLOWED_USERS)
              ▼
      ContentProvider ──► private repo  posts/<slug>.md
      (mock | github | gitlab)    read-only token, server-side only
```

## Modes

| `VIP_AUTH_MODE` | `VIP_CONTENT_SOURCE` | Result |
| --- | --- | --- |
| unset, production | any | Area off (404) |
| unset, preview/local | unset | Demo: two demo buttons, sample content |
| `demo` | `github`/`gitlab` | Refused, area off (demo may only front fake content) |
| `github` or `gitlab` | `github` or `gitlab` | Real sign-in, real private content |

Any missing secret, unknown value or empty allow-list switches the area off.

## Adding a tool

1. Add an entry to `src/lib/vip/tools/registry.ts`.
2. Add `src/app/vip/(members)/tools/<id>/page.tsx`; call `requireMember()` first,
   as the subnet calculator does.
3. Prefer client-only logic. Server-side fetches to user-supplied hosts need an
   allow-list (SSRF). Server actions must call `requireMember()` again.

## Going live: manual steps

None of these are done by the prototype PR.

1. **Private content repo.** Create a private repo (GitHub or GitLab), e.g.
   `bls-vip-content`, with `posts/<slug>.md`. Front matter:
   ```
   ---
   title: Landing zone guardrails
   summary: One line for the list
   date: 2026-12-01
   layer: Cloud
   ---
   ```
2. **Read-only content token**, scoped to that one repo:
   - GitHub: fine-grained PAT → *Only select repositories* → that repo →
     *Contents: Read-only* (nothing else). Set an expiry (90 days) and a
     calendar reminder.
   - GitLab: Project access token on that project → role *Reporter* →
     scope `read_repository` only, with an expiry.
3. **OAuth app for sign-in** (identity only, no repo scopes):
   - GitHub: Settings → Developer settings → OAuth Apps → New.
     Callback: `https://bluelayersystems.com/api/auth/callback/github`.
   - GitLab: User settings → Applications → scopes `read_user` only.
     Callback: `https://bluelayersystems.com/api/auth/callback/gitlab`.
   - Previews have changing URLs; use a second OAuth app for previews or
     test sign-in only on production/local.
4. **Vercel env vars** (Project → Settings → Environment Variables, scope
   *Production*, mark as Sensitive): `VIP_AUTH_MODE`, `VIP_CONTENT_SOURCE`,
   `VIP_ALLOWED_USERS`, `AUTH_SECRET` (`openssl rand -base64 32`),
   `AUTH_GITHUB_ID`/`AUTH_GITHUB_SECRET` (or GitLab pair), `VIP_CONTENT_REPO`,
   `VIP_CONTENT_TOKEN`. Redeploy.
5. **Vercel Firewall rate-limit rule** on `/api/auth/*` and `/vip/sign-in`
   (the middleware limiter is per-instance, best effort).
6. **GitHub repo settings** on this public repo: enable secret scanning and
   push protection, Dependabot alerts, and require the *Security and
   members-area checks* workflow on `main`.

See [threat-model.md](threat-model.md) for what each control is for.
