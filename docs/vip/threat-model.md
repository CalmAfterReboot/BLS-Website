# Members area: threat model

Scope: `/vip/*`, `/api/auth/*`, the content token and the private content repo.
Assets, in order: private content; the content token; member sessions; the
public site's availability.

## Controls

| Threat | Control |
| --- | --- |
| Private content committed to the public repo | Content only in a separate private repo. gitleaks in CI. Tests assert the sample-content marker never appears in `.next/static` or prerendered HTML/RSC. |
| Content baked into static build / CDN cache | All `/vip` routes `force-dynamic`; upstream fetches `cache: "no-store"`; responses `Cache-Control: private, no-store`; `noindex`. |
| Unauthenticated access | Middleware redirects requests with no session cookie; every page and server action re-checks the session (`requireMember()`), so a forged cookie gets nothing. |
| Authenticated non-member | Allow-list check on the provider's stable login; denied state shows no content. |
| Session theft / CSRF | Encrypted JWT in `HttpOnly`, `SameSite=Lax`, `Secure` + `__Secure-` cookie on HTTPS; 8 h lifetime. Auth.js double-submit CSRF token on sign-in/out; Next checks `Origin` on server actions. |
| Open redirect after sign-in | `callbackUrl` restricted to `/vip…` paths. |
| Brute force / credential stuffing | No passwords (OAuth only). Per-IP limiter on auth POSTs (10/min) plus a Vercel Firewall rule. |
| XSS via post Markdown | `react-markdown` without raw HTML; `javascript:` URLs stripped; CSP `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`. |
| Path traversal into the content API | Slugs limited to `[a-z0-9-]`, max 80 chars. |
| Misconfiguration opens the area | Config fails closed: unset on production, unknown values, missing secrets, empty allow-list or demo + real content all switch the area off. |
| Vulnerable or tampered dependencies | `npm audit --omit=dev --audit-level=high` in CI, Dependabot for npm and Actions, actions pinned to commit SHAs, CI token `contents: read`. |

## Blast radius if the content token leaks

- **What it grants:** read of one private repo's contents, nothing else (if
  scoped as in the README). No write, no other repos, no org or account
  settings, no Actions secrets.
- **Impact:** every members-only post (current and in history) is readable
  by whoever holds it until it is revoked or expires. Treat anything in the
  content repo as "could become public": no credentials, customer data or
  anything not anonymised.
- **Where it lives:** Vercel env var (Sensitive) only. Never sent to the
  browser, never logged (only upstream HTTP status is logged).
- **Response:** revoke the token at the provider, issue a new one, update the
  Vercel env var, redeploy. Review the repo's audit log / access log.
  Then rotate `AUTH_SECRET` (signs everyone out) if the Vercel project itself
  may have been exposed.

## If `AUTH_SECRET` leaks

Attacker can mint sessions for any login, including allow-listed ones, so
they can read members-only content. Rotate it in Vercel and redeploy; every
existing session becomes invalid. It cannot be used to reach the content repo
directly.

## Known limits of the prototype

- The in-memory rate limiter is per serverless instance; the Firewall rule is
  the real control.
- Auth.js v5 is still published as a beta (`5.0.0-beta.32`), pinned exactly.
- Allow-list changes need a redeploy (env var). A later step could move it to
  the private repo or Edge Config.
- Self-hosted GitLab needs its host added to CSP `form-action`.
