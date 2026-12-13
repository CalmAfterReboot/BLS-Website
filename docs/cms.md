# Content editor (Keystatic)

Posts are edited at `/keystatic`. It is not linked from the site.

Keystatic is a Git-backed CMS: it saves Markdown files into this repository,
so there is no database, no extra service and no cost beyond the existing
Vercel Hobby plan. Each save is a commit to `main`, which Vercel builds and
publishes like any other push.

| What | Where |
| --- | --- |
| Editor | `/keystatic` |
| Posts (files) | `content/posts/<slug>.md` |
| Posts (site) | `/posts`, `/posts/<slug>` |
| Schema | `keystatic.config.ts` |

Drafts (the **Draft** box ticked) are committed but not published. They show
in `npm run dev` so you can preview them.

## Editing locally

```bash
npm install
npm run dev
# open http://localhost:3000/keystatic
```

Saves write straight to `content/posts/`. Commit and push as usual.

## Connecting the deployed editor (one-off, about 5 minutes)

The deployed editor signs you in with GitHub. Only accounts with write access
to this repository can save. It needs a GitHub App, which Keystatic creates for
you:

1. Run the setup locally in GitHub mode:

   ```bash
   NEXT_PUBLIC_KEYSTATIC_STORAGE=github npm run dev
   ```

2. Open `http://localhost:3000/keystatic` and follow **Create GitHub App**.
   Install the app on `CalmAfterReboot/bls-website` only.
   Keystatic writes four values into `.env` (ignored by Git):
   `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`,
   `KEYSTATIC_SECRET`, `NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`.
3. In Vercel → Project → Settings → Environment Variables, add the same four
   values for **Production** and **Preview**. Treat the client secret and
   `KEYSTATIC_SECRET` as secrets.
4. In the GitHub App's settings (github.com → Settings → Developer settings →
   GitHub Apps), add a callback URL for each domain you will edit from:

   ```
   https://bluelayersystems.com/api/keystatic/github/oauth/callback
   https://www.bluelayersystems.com/api/keystatic/github/oauth/callback
   ```

   Preview deployments have changing URLs, so edit on production (or add a
   stable preview alias as another callback).
5. Redeploy. `/keystatic` then shows a GitHub sign-in instead of the
   "Editor not connected yet" page.

## Adding fields or collections

Edit `keystatic.config.ts`. Case studies and Methods are not in the editor yet:
their files have no frontmatter (the title is the first `# Heading`), so they
need a small migration before Keystatic can manage them.
