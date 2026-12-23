// Public summary of the Blue Layer Systems platform design (target design revision 6).
// Plain language: no abbreviations, no reference codes. The full design, with
// alternatives, trade-offs and failure handling, is in the private members area.
// Keep "running", "in review" and "planned" apart when editing. Conventions: docs/conventions.md.

export type DecisionStatus = "running" | "review" | "planned";

export interface Decision {
  id: string;
  area: string;
  title: string;
  status: DecisionStatus;
  /** Set at request time from a passing run record in the platform repository. */
  proof?: { date: string; url: string };
  what: string;
  why: string[];
  skills: string[];
  now: string;
  next: string;
}

export type StandardStatus = "designed" | "departure" | "planned";

export interface Standard {
  name: string;
  status: StandardStatus;
  how: string;
}

export const DECISIONS: Decision[] = [
  {
    id: "homelab-first",
    area: "Cloud",
    title: "Homelab for everyday compute, Azure for what must survive",
    status: "running",
    what: "Everything that runs all the time sits on one Proxmox host at home. Azure holds only the things that must outlive that host: infrastructure state, secrets and backups.",
    why: [
      "Cloud compute left running is what breaks a small budget. Storage and Key Vault cost about £1–2 a month.",
      "A backup kept on the machine it protects is not disaster recovery.",
      "The whole platform stays under £50 a month.",
    ],
    skills: ["Cloud cost control", "Hybrid architecture", "Backup and disaster recovery planning"],
    now: "Proxmox runs everything. Azure holds a setup in an old learning tenant that is being retired.",
    next: "A new Azure tenant, built from code.",
  },
  {
    id: "cloudflare-edge",
    area: "Edge",
    title: "Cloudflare Tunnel and Access in front of every service",
    status: "running",
    what: "Services are published through an outbound-only Cloudflare Tunnel, and Cloudflare Access checks every visitor before traffic reaches the house.",
    why: [
      "No inbound ports are open on the home network.",
      "Sign-in is checked at the edge, before any service sees a request.",
      "Cloudflare has no keyless sign-in for pipelines, so changes are applied from the workstation and checked weekly for drift.",
    ],
    skills: ["Zero trust access", "Edge security", "Infrastructure as code with Terraform"],
    now: "Tunnel and Access protect every service.",
    next: "Terraform owns all routing, and sign-in moves to Microsoft Entra with multi-factor authentication.",
  },
  {
    id: "state-storage",
    area: "Cloud",
    title: "OpenTofu, with state stored in Azure and no shared keys",
    status: "planned",
    what: "Infrastructure is applied with OpenTofu. Its state lives in Azure Storage, reached by identity rather than an account key, with one container per area.",
    why: [
      "There is no stored key to leak.",
      "Each pipeline identity can read only its own state.",
      "Modules are tested with both OpenTofu and Terraform, so either tool still works.",
    ],
    skills: ["Infrastructure as code", "Remote state design", "Least-privilege access"],
    now: "Terraform in the old learning tenant. The pipelines now say where state is stored; the new tenant is not built yet.",
    next: "Identity-based state in the new tenant.",
  },
  {
    id: "pipeline-sign-in",
    area: "Delivery",
    title: "Pipelines sign in to Azure without stored secrets",
    status: "planned",
    what: "GitHub pipelines sign in to Azure with OpenID Connect, using a separate identity for each job: one that can only read, one that applies changes, one that tears down, and so on.",
    why: [
      "No long-lived password sits in the pipeline.",
      "A pull request can only read. Applying changes needs the protected main branch.",
      "No pipeline identity can grant permissions, so the pipeline cannot be used to gain more access.",
    ],
    skills: ["Workload identity federation", "Least-privilege design", "Secure pipeline design"],
    now: "One shared identity with a stored secret, in the old learning tenant. The new identities come with the new tenant.",
    next: "Six separate identities, none able to grant permissions.",
  },
  {
    id: "ci-tools",
    area: "Delivery",
    title: "Three pipeline tools, only one of them applies changes",
    status: "running",
    what: "GitHub Actions is the only tool that changes infrastructure. GitLab runs checks and builds. One Azure DevOps pipeline previews changes and never applies them.",
    why: [
      "Two tools applying changes to the same state could collide.",
      "Only one tool holds powerful credentials.",
      "The same check-then-apply pattern is practised in all three tools.",
    ],
    skills: ["Continuous integration and delivery", "GitHub Actions", "GitLab", "Azure DevOps", "Security scanning in pipelines"],
    now: "GitHub Actions, with Semgrep and secret scanning on every change. The GitLab pipeline is in the repository and starts once its access token is set.",
    next: "GitLab checks and builds, then an Azure DevOps preview pipeline.",
  },
  {
    id: "gateway",
    area: "Application",
    title: "Language model gateway: harden now, rewrite in Go later",
    status: "running",
    what: "A small gateway checks keys and sits in front of LiteLLM and Ollama. LiteLLM is never exposed directly.",
    why: [
      "LiteLLM's own key check had a serious security flaw in 2026, so it should not face the internet.",
      "Removing its database and cache removes parts that were not needed.",
      "A Go rewrite adds per-key rate limits and a fast, small image.",
    ],
    skills: ["Application security", "Gateway design", "Go"],
    now: "Python gateway in front of LiteLLM. Blank keys are refused, LiteLLM has its own master key, and the unused cache is gone.",
    next: "Go gateway with per-key rate limits.",
  },
  {
    id: "talos-cluster",
    area: "Cluster",
    title: "Rebuild the Kubernetes cluster on Talos Linux",
    status: "planned",
    what: "The cluster is rebuilt on Talos Linux with Cilium networking, three control nodes and two workers, all defined in code.",
    why: [
      "Today's cluster was installed by hand and cannot be rebuilt from Git.",
      "Talos has no remote shell or package manager, and each node is one configuration file.",
      "Upgrades replace the whole system image and roll back on their own if a node fails.",
      "A separate throwaway cluster, built by hand with kubeadm, keeps the low-level skills sharp.",
    ],
    skills: ["Kubernetes administration", "Immutable infrastructure", "Cluster upgrades"],
    now: "k3s with three control nodes and two workers, installed by hand.",
    next: "Talos and Cilium, built beside k3s, then switched over.",
  },
  {
    id: "network",
    area: "Cloud",
    title: "Hub-and-spoke network, with a firewall that exists only when needed",
    status: "planned",
    what: "Azure networks follow a hub-and-spoke layout. The firewall, private endpoint and test machine are created for sessions of up to four hours, then deleted.",
    why: [
      "The networks and routes cost nothing when idle.",
      "The firewall is charged by the hour, so a permanent one would break the budget.",
      "It fails closed: when the firewall is gone, the spoke has no way out.",
    ],
    skills: ["Azure networking", "Firewall routing", "Private endpoints", "Cost-aware design"],
    now: "Hub and spoke in the old tenant, firewall space reserved but empty.",
    next: "Rebuilt in the new tenant, with firewall sessions.",
  },
  {
    id: "identity",
    area: "Security",
    title: "Hybrid identity with Conditional Access and time-limited admin roles",
    status: "planned",
    what: "A lab Active Directory with made-up users syncs to Microsoft Entra. Conditional Access rules are written in code, and admin roles are granted only for a limited time through Privileged Identity Management.",
    why: [
      "Identity is the real perimeter in Azure.",
      "Admins are cloud-only, so a compromised lab domain cannot reach the tenant.",
      "A stolen admin session expires on its own.",
      "Two emergency accounts with hardware keys raise an alert whenever they are used.",
    ],
    skills: ["Microsoft Entra", "Conditional Access", "Privileged Identity Management", "Active Directory"],
    now: "Security defaults only, in the old tenant.",
    next: "Built in the new tenant against the lab domain.",
  },
  {
    id: "homelab-pipeline",
    area: "Delivery",
    title: "A private pipeline for changes to the homelab",
    status: "planned",
    what: "A small private repository holds the real machine list and the workflows that change the homelab. Its runner sits at home, connects out to GitHub and runs only when started by hand.",
    why: [
      "A runner on a public repository could run code from a stranger's pull request.",
      "The roles and modules stay public; only the machine list and the trigger are private.",
    ],
    skills: ["Self-hosted runners", "Secure automation", "Ansible"],
    now: "Homelab changes are run by hand.",
    next: "A private repository with its own runner.",
  },
  {
    id: "host-automation",
    area: "Hosts",
    title: "Ansible and Packer for every machine outside the cluster",
    status: "planned",
    what: "Five tested Ansible roles build every machine. Packer rebuilds the machine templates each month. Weekly checks report drift, and monthly patching stops at the first failure.",
    why: [
      "Talos removes operating system work from the cluster, so the automation practice moves to the rest of the fleet.",
      "Two copies of one role had already drifted apart. One tested set fixes that.",
      "Proxmox is reached with a limited access token, never the root password.",
    ],
    skills: ["Configuration management", "Image building", "Patching and drift control", "Testing infrastructure code"],
    now: "One hardening role in two copies, and a template built by hand.",
    next: "Tested roles, monthly templates, drift checks and patching.",
  },
  {
    id: "gitops",
    area: "Delivery",
    title: "Argo CD manages itself and every workload from Git",
    status: "planned",
    what: "Argo CD deploys everything from Git, including its own settings. Each workload names the clusters it runs on.",
    why: [
      "Argo CD itself is the one thing not in Git today, which makes it the biggest drift risk.",
      "Clusters pull their changes, so cluster credentials never leave the cluster.",
      "A short-lived cloud cluster receives only the workloads meant for it.",
    ],
    skills: ["GitOps", "Argo CD", "Multi-cluster delivery"],
    now: "Argo CD installed by hand.",
    next: "Argo CD managed from Git.",
  },
  {
    id: "secrets",
    area: "Security",
    title: "Secrets come from Azure Key Vault",
    status: "planned",
    what: "External Secrets reads secrets from Azure Key Vault and signs in with the cluster's own identity, so no cloud password is stored in the cluster.",
    why: [
      "Today's sealed secrets work only on the cluster that sealed them.",
      "One store serves the homelab and the cloud cluster, so a password is changed in one place.",
      "Running workloads keep their secrets if Azure is unreachable.",
    ],
    skills: ["Secrets management", "Azure Key Vault", "Workload identity"],
    now: "Sealed Secrets, tied to one cluster.",
    next: "External Secrets reading Key Vault.",
  },
  {
    id: "network-policy",
    area: "Security",
    title: "Deny all traffic by default inside the cluster",
    status: "planned",
    what: "Cilium blocks all traffic between application workloads unless a rule next to the workload allows it. Kubernetes' built-in checks stop unsafe workloads, and a policy engine comes only once images are signed.",
    why: [
      "Partial coverage gives false confidence, so the default must be deny everywhere.",
      "Built-in checks cannot block the cluster from starting, unlike an extra policy service.",
    ],
    skills: ["Kubernetes network security", "Cilium", "Admission control"],
    now: "Traffic rules in one namespace only.",
    next: "Deny by default across the cluster.",
  },
  {
    id: "storage-recovery",
    area: "Cluster",
    title: "Storage and recovery with Proxmox volumes and Velero",
    status: "planned",
    what: "Cluster volumes live on the host's solid-state drives. Velero copies data to Azure, cluster snapshots are encrypted before upload, and restores are timed.",
    why: [
      "Copies on the same host add no resilience.",
      "Off-host copies are the only real disaster recovery.",
      "Deleted backups are kept for 14 days.",
    ],
    skills: ["Kubernetes storage", "Backup and restore", "Recovery testing"],
    now: "Nothing on the cluster stores data yet.",
    next: "Volumes, backups and a timed restore.",
  },
  {
    id: "cloud-cluster",
    area: "Cloud",
    title: "Azure Kubernetes Service only in four-hour sessions",
    status: "planned",
    what: "A managed Azure cluster is created for a session and deleted after four hours by a scheduled job. Later, Argo CD at home deploys to it as well.",
    why: [
      "A permanent managed cluster would break the budget.",
      "A scheduled teardown makes sure nothing is left running.",
      "The first sessions practise an upgrade under load.",
    ],
    skills: ["Azure Kubernetes Service", "Ephemeral environments", "Automated teardown"],
    now: "No cloud cluster running.",
    next: "Four-hour sessions, then joined to Argo CD.",
  },
  {
    id: "aws-session",
    area: "Cloud",
    title: "One Amazon Web Services session to test portability",
    status: "planned",
    what: "One pipeline run creates a small Amazon Kubernetes cluster, deploys the same chart and deletes everything at the end. It signs in without stored keys, as on Azure.",
    why: ["Shows the pipeline and charts are not tied to Azure.", "The only lasting resource is one sign-in role."],
    skills: ["Amazon Web Services", "Cloud portability", "Keyless pipeline sign-in"],
    now: "Nothing on Amazon Web Services.",
    next: "One session.",
  },
  {
    id: "alerting",
    area: "Operations",
    title: "Alerts that still arrive when the host is down",
    status: "planned",
    what: "Alertmanager sends critical alerts to one channel. A heartbeat goes to a service outside the house, so a silent host also raises an alert.",
    why: ["A dead host cannot send its own alert.", "Alerts nobody receives are not monitoring."],
    skills: ["Monitoring and alerting", "Service level objectives", "Prometheus"],
    now: "Prometheus rules only, with no alerts sent.",
    next: "Alertmanager with an outside heartbeat, then a first service level objective.",
  },
  {
    id: "supply-chain",
    area: "Delivery",
    title: "Pin every image and action now, sign images later",
    status: "planned",
    what: "Images and pipeline actions are pinned to exact versions, with Renovate proposing updates. Once the Go gateway exists, its images are built, signed and checked before they run.",
    why: [
      "A movable tag means the cluster can run something nobody reviewed.",
      "The only image built here today is being retired, so signing it now is wasted effort.",
    ],
    skills: ["Software supply chain security", "Image signing", "Dependency updates"],
    now: "Pinned by tag.",
    next: "Pinned by exact version, then signed images.",
  },
];

export const STANDARDS: Standard[] = [
  {
    name: "Azure Well-Architected Framework",
    status: "designed",
    how: "Cost, security and operations are covered in code. Reliability is a stated departure: one host and one region, with recovery times written down and practised.",
  },
  {
    name: "Microsoft Cloud Adoption Framework",
    status: "departure",
    how: "Hub-and-spoke in one subscription, and the firewall exists only in sessions. Both are recorded departures, with what would reverse them.",
  },
  {
    name: "Zero Trust and the UK National Cyber Security Centre cloud principles",
    status: "designed",
    how: "Identity as the perimeter, time-limited admin roles, multi-factor sign-in and no inbound ports.",
  },
  {
    name: "Center for Internet Security benchmarks",
    status: "designed",
    how: "Each machine template and the cluster are scanned against the benchmark.",
  },
  {
    name: "Supply-chain Levels for Software Artifacts",
    status: "planned",
    how: "Build records and signatures for images, checked before they run. Two-person review is not possible with one operator, and is recorded as a departure.",
  },
  {
    name: "OpenGitOps principles",
    status: "designed",
    how: "Everything is declared in Git, pulled by the cluster and kept in sync. Argo CD itself moves into Git in the cluster rebuild.",
  },
  {
    name: "Secure Software Development Framework",
    status: "designed",
    how: "Branch protection, pinned actions, scanning in every pipeline, and critical findings fixed within seven days.",
  },
];
