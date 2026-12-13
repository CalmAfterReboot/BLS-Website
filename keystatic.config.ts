import { config, collection, fields } from "@keystatic/core";

// Git-backed CMS. Every save is a commit to this repository, so content stays
// in Markdown alongside the code: no database, nothing extra to host, and the
// normal Vercel build publishes it.
//
// Storage:
// - Local dev (`npm run dev`): edits write straight to the files on disk.
// - Deployed: GitHub mode. Sign-in is GitHub OAuth through a GitHub App, and
//   only accounts with write access to the repository can save. It switches on
//   once NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG is set (see docs/cms.md).
//   NEXT_PUBLIC_KEYSTATIC_STORAGE=github forces it on for the one-off local
//   setup run that creates the GitHub App.
const useGitHub =
  process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE === "github" ||
  Boolean(process.env.NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG);

export default config({
  storage: useGitHub
    ? { kind: "github", repo: { owner: "CalmAfterReboot", name: "bls-website" } }
    : { kind: "local" },
  ui: {
    brand: { name: "Blue Layer Systems" },
  },
  collections: {
    posts: collection({
      label: "Posts",
      slugField: "title",
      path: "content/posts/*",
      format: { contentField: "content" },
      entryLayout: "content",
      columns: ["title", "date"],
      schema: {
        title: fields.slug({
          name: { label: "Title", validation: { isRequired: true } },
          slug: { label: "URL slug", description: "Used in /posts/<slug>." },
        }),
        summary: fields.text({
          label: "Summary",
          description: "One or two sentences. Shown on the posts list and used as the page description.",
          multiline: true,
          validation: { isRequired: true, length: { max: 280 } },
        }),
        date: fields.date({
          label: "Published",
          defaultValue: { kind: "today" },
          validation: { isRequired: true },
        }),
        layer: fields.select({
          label: "Layer",
          description: "Which layer of the estate the post is mainly about.",
          options: [
            { label: "Network", value: "Network" },
            { label: "Identity & devices", value: "Identity & devices" },
            { label: "Cloud", value: "Cloud" },
            { label: "Platform", value: "Platform" },
            { label: "General", value: "General" },
          ],
          defaultValue: "General",
        }),
        draft: fields.checkbox({
          label: "Draft",
          description: "Drafts are saved to the repository but not shown on the site.",
          defaultValue: true,
        }),
        content: fields.markdoc({
          label: "Content",
          extension: "md",
          options: { image: false },
        }),
      },
    }),
  },
});
