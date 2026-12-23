# Members area (`/vip`)

A private area for the site owner: the full target design walked section by
section, the defence pack, the course, and any other notes, all editable from
the site. The **code** lives in this public repo. The **content** lives in the
private repo `CalmAfterReboot/bls-platform-private` and is read and written on
the server at request time. Nothing private is committed here or baked into
the build.

```
browser ──► /vip/* and /api/vip/*   (middleware: no cookie = sign-in or 401; no-store; noindex; rate limit)
                │
                ▼
         requireOwner() / ownerApiStatus()   every page and every write, on the server
                │    Auth.js session (encrypted JWT cookie, 8 h)
                │    + numeric GitHub user id must be in VIP_OWNER_GITHUB_IDS (default 61584576)
                ▼
         GitHub REST API  ── with the owner's GitHub App user token (inside the encrypted cookie)
                │              App installed on ONE private repo, Contents read/write, token expires in 8 h
                ▼
         bls-platform-private@main   every *.md file; each save is a commit
```

## What it does

- `/vip`: the folders and pages in the content repo.
- `/vip/read/<path>`: one page, with the folder's pages in a sidebar and
  Previous / Next to walk them in order (files are ordered by name, so number
  them: `01-…`, `02-…`). YAML front matter is shown as a header.
- `/vip/edit/<path>`: Markdown editor with preview, Ctrl+S to save, optional
  change note as the commit message, delete. A save names the version it
  started from, so a change made elsewhere is never overwritten (you get a
  conflict message instead).
- `/vip/new`: new page in any folder; a new folder name creates the folder.
- Every members page: side navigation on wide screens, and a side panel with the Ask assistant and the command reference. See [assistant.md](assistant.md).

## Modes

| Environment | Result |
| --- | --- |
| Production, `AUTH_SECRET` + `AUTH_GITHUB_ID` + `AUTH_GITHUB_SECRET` set | GitHub sign-in, real content |
| Production, any of those missing | Area off (404), footer link hidden |
| Preview or local, nothing set | Demo: "demo owner" / "demo visitor" buttons, in-memory sample content |
| `VIP_AUTH_MODE=demo` on production | Refused unless `VIP_ALLOW_DEMO_IN_PRODUCTION=true` |

Optional overrides: `VIP_OWNER_GITHUB_IDS`, `VIP_CONTENT_REPO`, `VIP_CONTENT_REF`.

## Going live: the owner's steps (about 10 minutes)

1. **Create a GitHub App** at <https://github.com/settings/apps/new>:
   - Name: anything unique, e.g. `bls-members-<yourname>`. Homepage: `https://bluelayersystems.com`.
   - Callback URLs: `https://bluelayersystems.com/api/auth/callback/github` and
     `https://www.bluelayersystems.com/api/auth/callback/github`.
   - Leave **Expire user authorization tokens** ticked. Untick **Webhook → Active**.
   - Repository permissions: **Contents → Read and write**. Nothing else.
   - Where can it be installed: **Only on this account**. Create.
   - On the app page: copy the **Client ID**, then **Generate a new client secret** and copy it.
2. **Install the App**: left menu **Install App** → your account → **Only select
   repositories** → `bls-platform-private` → Install.
3. **Vercel** → `bls-website` → Settings → Environment Variables, environment
   **Production**, each marked **Sensitive**:
   - `AUTH_GITHUB_ID` = the Client ID
   - `AUTH_GITHUB_SECRET` = the client secret
   - `AUTH_SECRET` = 32+ random characters (`openssl rand -base64 33`, or a password manager's generator)
4. Merge the PR (or redeploy if already merged), open `/vip`, choose
   **Continue with GitHub**, and approve the App once.

Sign-in on preview URLs won't work with this App (their URLs change). Previews
run the demo instead.

## Adding a tool

1. Add an entry to `src/lib/vip/tools/registry.ts`.
2. Add `src/app/vip/(members)/tools/<id>/page.tsx`; call `requireOwner()` first.
3. Prefer client-only logic. Server-side fetches to user-supplied hosts need an
   allow-list (SSRF).

See [threat-model.md](threat-model.md) for what each control is for.
