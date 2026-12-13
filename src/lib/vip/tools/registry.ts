// Members-area tools are modules: each one registers here with its metadata
// and lives under src/app/vip/(members)/tools/<id>/. Adding a tool means
// adding one entry and one route folder; the overview and tools index pick it
// up automatically, and the route inherits the members-only guard.
//
// Rules for new tools (see docs/vip/threat-model.md):
// - Prefer client-side computation. A tool that makes server-side requests to
//   user-supplied hosts is an SSRF risk and needs an allow-list.
// - Never echo secrets or tokens back to the browser.
// - Server actions must re-check membership with requireMember().

export type ToolStatus = "available" | "planned";

export interface VipTool {
  id: string;
  name: string;
  summary: string;
  layer: "Network" | "Identity & devices" | "Cloud" | "Platform";
  status: ToolStatus;
  /** Runs entirely in the browser (no server calls). */
  clientOnly: boolean;
}

export const VIP_TOOLS: VipTool[] = [
  {
    id: "cidr",
    name: "Subnet calculator",
    summary: "Split an IPv4 CIDR block into network, broadcast, usable range and host count.",
    layer: "Network",
    status: "available",
    clientOnly: true,
  },
  {
    id: "policy-diff",
    name: "Policy diff",
    summary: "Compare two Azure Policy or Conditional Access exports side by side.",
    layer: "Cloud",
    status: "planned",
    clientOnly: true,
  },
  {
    id: "pipeline-lint",
    name: "Pipeline security lint",
    summary: "Check a CI workflow for unpinned actions, broad tokens and secret exposure.",
    layer: "Platform",
    status: "planned",
    clientOnly: true,
  },
];

export function getTool(id: string) {
  return VIP_TOOLS.find((t) => t.id === id);
}
