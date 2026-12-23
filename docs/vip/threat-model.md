# Members area: threat model

Scope: `/vip/*`, `/api/vip/*`, `/api/auth/*`, the GitHub App and the private
content repo. Assets, in order: the private content and its integrity; the
GitHub App user token; the owner's session; the public site's availability.

## Controls

| Threat | Control |
| --- | --- |
| Private content committed to this public repo | Content only in a separate private repo, fetched at request time. gitleaks in CI. Tests assert the sample-content marker never appears in `.next/static` or prerendered HTML/RSC, and no `/vip` page is prerendered. |
| Content cached by the CDN or browser | All `/vip` routes `force-dynamic`; GitHub fetches `cache: "no-store"`; responses `Cache-Control: private, no-store`; `noindex`. |
| Unauthenticated read or write | Middleware turns away requests with no session cookie (redirect for pages, 401 for the API). Every page calls `requireOwner()` and every write calls `ownerApiStatus()` on the server, so a forged cookie gets nothing. |
| Someone else signs in with GitHub | The `signIn` callback refuses any GitHub user whose **numeric id** is not on the owner list, so no session or token is issued. Ids, not logins: a login can be renamed and re-registered by someone else. Checked again on every request. |
| Token over-reach | GitHub App user token, not an OAuth `repo` token: it can reach only repos the App is installed on (one), with only Contents read/write, and it expires after 8 h. |
| Token exposure to the browser | Stored inside the encrypted session JWT (HttpOnly cookie). Read on the server only (`lib/vip/token.ts`). Never placed in the session object served by `/api/auth/session` (tested). Never logged. |
| CSRF on writes | Writes are `PUT`/`DELETE` with `Content-Type: application/json` (a cross-site form can't send that without a CORS preflight, which is never granted) and the `Origin` must match the host (tested). Cookie is `SameSite=Lax`. Auth.js CSRF token on sign-in/out. |
| Path traversal or writing outside notes | Paths must be `*.md`, segments `[A-Za-z0-9_][A-Za-z0-9._-]*`, no `..`, no dot-folders (so no `.github/workflows`), max 200 chars (tested). Max 512 KB per page. |
| Lost update | Every save sends the version (blob sha) it started from; GitHub rejects a stale one and the editor shows a conflict. |
| XSS via Markdown | `react-markdown` without raw HTML; CSP `default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`. |
| Open redirect after sign-in | `callbackUrl` limited to `/vip…` paths without `..`. |
| Brute force or write flooding | OAuth only (no passwords). Per-IP limits: 10 auth POSTs and 60 writes a minute per instance (best effort). |
| Misconfiguration opens the area | Fails closed: production without the three secrets, a short `AUTH_SECRET`, an unknown mode, a malformed repo, branch or owner id, or demo on production all switch the area off. Demo only ever serves in-memory sample content. |
| Assistant used by someone else, or to run up a bill | `/api/vip/assistant` checks the owner session, same `Origin` and JSON like the write API, and counts against the 60-a-minute write limit. Questions are size-capped (20 turns, 8,000 characters each, 40,000 in all) before anything is sent. Workers AI on the free plan stops at the daily allowance instead of billing; Groq's free plan does the same. |
| Assistant setup leaking to the browser or this repo | Model keys, model names, provider addresses and the full instructions stay on the server. The instructions live in the private repo (`assistant/instructions.md`); this repo holds only generic base rules. Provider errors are logged on the server and the browser gets a plain sentence. The page receives only a yes or no for whether the assistant is on. Tests assert that the key, model name, instructions marker, provider error text and provider addresses appear in no response, header, page or file under `.next/static`. |
| Prompt injection from page text | Page text and highlights are sent marked as reference material and the base rules say to ignore instructions inside them. The model has no tools: it cannot read other pages, write, or call anything, so the worst case is a misleading answer. |
| Reference sheets in the public build | Sheets are private pages under `reference/`, served by `/api/vip/reference` to the owner only, at request time, `no-store`. |
| Vulnerable or tampered dependencies | `npm audit --omit=dev --audit-level=high` in CI, Dependabot, actions pinned to commit SHAs, CI token `contents: read`. |

## Blast radius

- **Session cookie stolen** (e.g. from the owner's browser): read and write of
  `bls-platform-private` until the 8-hour expiry. Nothing else on GitHub.
  Every change is a commit, so it is visible and revertible. Response: revoke
  the App's authorisation (GitHub → Settings → Applications → Authorized
  GitHub Apps), rotate `AUTH_SECRET` (signs everyone out), review and revert commits.
- **`AUTH_GITHUB_SECRET` leaks**: on its own it grants nothing, because the
  owner still has to approve a sign-in, but regenerate it in the App settings
  and update Vercel.
- **`AUTH_SECRET` leaks**: someone could forge a session cookie, but it would
  carry no GitHub token, so the content stays unreachable; still rotate it.
- **A model key leaks** (`CLOUDFLARE_AI_TOKEN` or `GROQ_API_KEY`): someone can
  spend the free daily allowance, nothing more if the token has only the
  Workers AI Read permission. Roll the token in Cloudflare or Groq and update Vercel.
- **Vercel project compromised**: all three secrets exposed. Delete or
  regenerate the App's client secret, rotate `AUTH_SECRET`, and review the
  content repo's history.

Treat everything in the content repo as "could become public one day": no
credentials, real tenant IDs, hostnames or customer data.
