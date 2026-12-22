// Delivery phases for the BLS platform (roadmap revision 3, 28 months).
// Months count from the start of the plan. Public: no personal or job-search timing.

export interface Phase {
  months: string;
  title: string;
  build: string[];
  cert?: string;
}

export const PHASES: Phase[] = [
  {
    months: "1–3",
    title: "Hosts in code",
    build: [
      "Ansible roles with Molecule tests and an OpenSCAP-gated Packer template",
      "Private ops repo with a self-hosted runner that only changes things by dispatch",
      "New Azure tenant, built from code",
    ],
    cert: "AZ-104",
  },
  {
    months: "4–6",
    title: "Azure landing zone",
    build: [
      "Hub-and-spoke network, with firewall and private-endpoint sessions",
      "OpenTofu state in Azure Storage with Entra authentication",
      "Six CI identities on OIDC, none of which can grant roles",
    ],
    cert: "AZ-305",
  },
  {
    months: "7–9",
    title: "Identity",
    build: [
      "Lab AD domain with synthetic users, synced by Entra Cloud Sync",
      "Conditional Access in code, PIM for time-limited admin roles",
      "First SLO with a burn-rate alert",
    ],
    cert: "SC-300",
  },
  {
    months: "10–12",
    title: "Managed Kubernetes and operations",
    build: [
      "First AKS sessions with a 4-hour TTL and automatic teardown",
      "Azure DevOps plan pipeline (read-only)",
      "Patching and drift checks across every VM",
    ],
    cert: "SC-100",
  },
  {
    months: "13–16",
    title: "Cluster rebuild",
    build: [
      "Talos Linux and Cilium replace k3s, defined in OpenTofu",
      "Argo CD manages itself; External Secrets reads Key Vault",
      "Velero and etcd snapshots, with a timed restore",
    ],
  },
  {
    months: "17–18",
    title: "Multi-cluster GitOps",
    build: ["AKS joins Argo CD through Key Vault registration"],
    cert: "CKA",
  },
  {
    months: "19–21",
    title: "Gateway and supply chain",
    build: [
      "Go LLM gateway with per-key rate limits",
      "Images built, SBOM'd, signed and verified at admission",
      "One EKS session on OIDC, running the same chart",
    ],
  },
  {
    months: "22–24",
    title: "Observability",
    build: ["Logs, traces and more SLOs", "Audit alerts within five minutes"],
  },
  {
    months: "25–28",
    title: "Data and buffer",
    build: ["CloudNativePG for stateful workloads", "Time held back for slippage"],
  },
];
