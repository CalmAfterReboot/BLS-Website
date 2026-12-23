// Build order for the Blue Layer Systems platform (roadmap revision 3).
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
      "Branch protection, secret scanning and pipeline actions pinned to exact versions",
      "Strict key checks on the language model gateway, and multi-factor sign-in at the Cloudflare edge",
      "Remaining stored cloud credentials removed",
    ],
  },
  {
    step: 2,
    title: "Hosts in code",
    build: [
      "Ansible roles with automated tests, and a Packer machine template that must pass a security scan",
      "Private repository with a home runner that makes changes only when started by hand",
      "New Azure tenant, built from code",
    ],
  },
  {
    step: 3,
    title: "Azure landing zone",
    build: [
      "Hub-and-spoke network, with a firewall that exists only during sessions",
      "OpenTofu state in Azure Storage, reached by identity instead of a key",
      "Six pipeline identities with no stored secrets, none able to grant permissions",
    ],
  },
  {
    step: 4,
    title: "Identity",
    build: [
      "Lab Active Directory with made-up users, synced to Microsoft Entra",
      "Conditional Access in code, and admin roles granted for a limited time",
      "First service level objective, with an alert when it is at risk",
    ],
  },
  {
    step: 5,
    title: "Cloud Kubernetes and operations",
    build: [
      "First Azure Kubernetes Service sessions, deleted automatically after four hours",
      "Azure DevOps pipeline that previews changes and never applies them",
      "Patching and drift checks on every virtual machine",
    ],
  },
  {
    step: 6,
    title: "Cluster rebuild",
    build: [
      "Talos Linux and Cilium replace k3s, defined in OpenTofu",
      "Argo CD manages itself from Git, and secrets come from Key Vault",
      "Backups to Azure, with a timed restore",
    ],
  },
  {
    step: 7,
    title: "One delivery system for every cluster",
    build: ["The cloud cluster joins Argo CD, so one Git repository deploys to home and cloud"],
  },
  {
    step: 8,
    title: "Gateway and supply chain",
    build: [
      "Go language model gateway with per-key rate limits",
      "Images built, signed, and checked before they run",
      "One Amazon Web Services session running the same chart, with no stored keys",
    ],
  },
  {
    step: 9,
    title: "Monitoring and tracing",
    build: ["Logs, traces and more service level objectives", "Security audit alerts within five minutes"],
  },
  {
    step: 10,
    title: "Data services",
    build: ["CloudNativePG runs PostgreSQL databases on the cluster", "Backup and restore drills for the database"],
  },
];
