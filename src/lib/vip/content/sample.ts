import "server-only";

// Fake content for demo mode (local and Vercel previews). Never real material.
// The marker lets the tests prove that content never reaches the static build.
export const SAMPLE_MARKER = "VIP-SAMPLE-CONTENT-7f3a";

export const SAMPLE_IMAGES: Record<string, string> = {
  "course/steps/01-hosts/images/first-lesson.svg": `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="200" viewBox="0 0 640 200"><rect width="640" height="200" fill="#1b2638"/><rect x="24" y="80" width="260" height="40" fill="none" stroke="#f5b942" stroke-width="4"/><text x="40" y="106" fill="#e6edf7" font-family="monospace" font-size="18">ansible --version</text></svg>`,
};

export const SAMPLE_FILES: Record<string, string> = {
  "README.md": `# Private notes (sample)

This is demo content. In the real area this list shows every Markdown file in the private content repo.

${SAMPLE_MARKER}
`,
  "design/README.md": `# Target design (sample)

Walk the sections in order with Next and Previous.

1. [Overview](01-overview.md)
2. [Network](02-network.md)
`,
  "design/01-overview.md": `# Overview

Sample section. The real design is split into one page per section.

## Operating rules

1. **Budget** is capped.
2. **Configuration lives in code.**

Next: [Network](02-network.md#hub-and-spoke).

${SAMPLE_MARKER}
`,
  "design/02-network.md": `# Network

## Hub and spoke

| Always on | Sessions only |
| --- | --- |
| VNets, peering, NSGs | Firewall, private endpoint |

\`\`\`hcl
# modules/network/main.tf
resource "azurerm_virtual_network" "hub" {
  name          = "vnet-hub"
  address_space = ["10.0.0.0/22"]
}
\`\`\`
`,
  "course/steps/01-hosts/01-first-lesson.md": `---
id: first-lesson
title: First lesson (sample)
step: 1
months: 1-3
hours: 2
status: validated
validated:
  - "Sample check: script passes shellcheck"
sources:
  - title: Ansible documentation (sample)
    url: https://docs.ansible.com/
    kind: docs
    checked: 2026-12-23
  - title: A book chapter (sample)
    kind: book
    checked: not opened
---

## Goal

Show how a lesson with front matter renders.

## Build

\`\`\`bash
# scripts/check.sh
ansible --version
\`\`\`

![The command to run, outlined](images/first-lesson.svg)
`,
  "explain/course/steps/01-hosts/01-first-lesson.json": JSON.stringify({
    "2f196a2a": [
      [1, 1, "The first line is only a note naming the script."],
      [2, 2, "Then we ask Ansible for its version, to prove it is installed."],
    ],
  }),
  "course/index.json": JSON.stringify({
    course: "Sample course",
    steps: [{ id: "01-hosts", title: "Step 1: Hosts (sample)", lessons: [{ title: "First lesson (sample)", path: "steps/01-hosts/01-first-lesson.md" }] }],
  }),
  "reference/kubectl.md": `# kubectl (sample)

Sample reference sheet. ${SAMPLE_MARKER}

## Look around

\`\`\`bash
kubectl get pods -A
\`\`\`

## Roll back

\`\`\`bash
kubectl rollout undo deployment/web
\`\`\`
`,
  "assistant/instructions.md": `# Assistant instructions (sample)

SAMPLE-INSTRUCTIONS-91c2. Answer as a helpful lab assistant.
`,
};

// One stand-in clip for demo mode and the tests (the start of an MP3 frame).
export const SAMPLE_CLIPS: Record<string, Uint8Array> = { "00000000000000000000000000000000": new Uint8Array([0xff, 0xfb, 0x90, 0x00]) };
