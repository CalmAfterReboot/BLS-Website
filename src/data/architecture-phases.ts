// Delivery phases for the BLS platform (roadmap revision 3).
// Public: phases are described by the labs and what gets built, with no dates or certifications.

export interface Phase {
  step: number;
  title: string;
  build: string[];
}

export const PHASES: Phase[] = [
  {
    step: 1,
    title: "Baseline hardening",
    build: [
      "Branch protection, secret scanning and actions pinned by commit SHA",
      "Strict key checks on the LLM gateway and MFA at the Cloudflare edge",
      "Remaining stored cloud credentials removed",
    ],
  },
  {
    step: 2,
    title: "Hosts in code",
    build: [
      "Ansible roles with Molecule tests and an OpenSCAP-gated Packer template",
      "Private ops repo with a self-hosted runner that only changes things by dispatch",
      "New Azure tenant, built from code",
    ],
  },
  {
    step: 3,
    title: "Azure landing zone",
    build: [
      "Hub-and-spoke network, with firewall and private-endpoint sessions",
      "OpenTofu state in Azure Storage with Entra authentication",
      "Six CI identities on OIDC, none of which can grant roles",
    ],
  },
  {
    step: 4,
    title: "Identity",
    build: [
      "Lab AD domain with synthetic users, synced by Entra Cloud Sync",
      "Conditional Access in code, PIM for time-limited admin roles",
      "First SLO with a burn-rate alert",
    ],
  },
  {
    step: 5,
    title: "Managed Kubernetes and operations",
    build: [
      "First AKS sessions with a 4-hour TTL and automatic teardown",
      "Azure DevOps plan pipeline (read-only)",
      "Patching and drift checks across every VM",
    ],
  },
  {
    step: 6,
    title: "Cluster rebuild",
    build: [
      "Talos Linux and Cilium replace k3s, defined in OpenTofu",
      "Argo CD manages itself; External Secrets reads Key Vault",
      "Velero and etcd snapshots, with a timed restore",
    ],
  },
  {
    step: 7,
    title: "Multi-cluster GitOps",
    build: ["AKS joins Argo CD through Key Vault registration"],
  },
  {
    step: 8,
    title: "Gateway and supply chain",
    build: [
      "Go LLM gateway with per-key rate limits",
      "Images built, SBOM'd, signed and verified at admission",
      "One EKS session on OIDC, running the same chart",
    ],
  },
  {
    step: 9,
    title: "Observability",
    build: ["Logs, traces and more SLOs", "Audit alerts within five minutes"],
  },
  {
    step: 10,
    title: "Data services",
    build: ["CloudNativePG for stateful workloads", "Backup and restore drills for the database"],
  },
];
