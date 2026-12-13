import type { ContentProvider, VipPost } from "./types";

// Clearly fake sample content for the prototype and for demo mode. Nothing
// here is private; the real posts live in a separate private repository.
// The marker string lets the tests prove this never lands in static output.
export const MOCK_MARKER = "VIP-SAMPLE-CONTENT-7f3a";

const POSTS: VipPost[] = [
  {
    slug: "sample-landing-zone-guardrails",
    title: "Sample: landing zone guardrails checklist",
    summary: "Placeholder post showing how a members-only checklist would look.",
    date: "2026-12-01",
    layer: "Cloud",
    body: `> Sample content (${MOCK_MARKER}). The real version of this post would come from the private content repository.

## What this would cover

- Policy assignments at the management group level
- Which deny policies are safe to enforce on day one
- A short rollback note for each

## Example table

| Control | Mode | Notes |
| --- | --- | --- |
| Allowed locations | Deny | Placeholder |
| Diagnostic settings | DeployIfNotExists | Placeholder |
`,
  },
  {
    slug: "sample-conditional-access-baseline",
    title: "Sample: Conditional Access baseline walkthrough",
    summary: "Placeholder post for an identity runbook with step-by-step notes.",
    date: "2026-11-18",
    layer: "Identity & devices",
    body: `> Sample content (${MOCK_MARKER}). Placeholder text only.

## Steps

1. Create break-glass accounts and exclude them.
2. Start every policy in report-only mode.
3. Review sign-in logs before switching to on.

\`\`\`powershell
# Placeholder snippet
Get-MgIdentityConditionalAccessPolicy | Select-Object DisplayName, State
\`\`\`
`,
  },
  {
    slug: "sample-sdwan-failover-test",
    title: "Sample: SD-WAN failover test plan",
    summary: "Placeholder post for a network test plan template.",
    date: "2026-11-02",
    layer: "Network",
    body: `> Sample content (${MOCK_MARKER}). Placeholder text only.

## Test matrix

- Pull primary link, measure convergence
- Degrade latency on primary, confirm SLA steering
- Restore and confirm fail-back is clean
`,
  },
];

export const mockProvider: ContentProvider = {
  name: "mock",
  async listPosts() {
    return POSTS.map(({ body: _body, ...meta }) => meta);
  },
  async getPost(slug) {
    return POSTS.find((p) => p.slug === slug) ?? null;
  },
};
