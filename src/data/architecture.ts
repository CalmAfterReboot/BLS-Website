// Employer-facing summary of the BLS platform design (target design revision 6).
// Derived from the private defence pack with interview answers, weak-spot notes
// and compromise scenarios removed. Keep "today" and "planned" apart when editing.

export type DecisionStatus = "today" | "planned" | "review" | "progress";

export interface Decision {
  id: string;
  code: string;
  layer: string;
  title: string;
  status: DecisionStatus;
  today: string;
  target: string;
  verdict: string;
  why: string[];
  alternatives: { option: string; reason: string }[];
  tradeoffs: string[];
  failureModes: { risk: string; control: string }[];
  build: string[];
}

export type StandardStatus = "designed" | "departure" | "planned" | "proven";

export interface Standard {
  framework: string;
  area: string;
  status: StandardStatus;
  note: string;
}

export interface Component {
  zone: string;
  name: string;
  today: string | null;
  target: string;
  decision: string;
  isNew: boolean;
}

export const DECISIONS: Decision[] = [
  {
    "id": "d-13",
    "code": "D-13",
    "layer": "Cluster",
    "title": "Talos Linux instead of k3s",
    "status": "planned",
    "today": "k3s with three control planes and two workers, installed by hand. It can’t yet be rebuilt from Git.",
    "target": "Step 6, months 13–16: Talos + Cilium built beside k3s, then cut over. k3s is pinned in step 1 and kept until then",
    "verdict": "Rebuild the cluster on Talos Linux with Cilium (three control planes, two workers), defined in OpenTofu. Keep a throwaway kubeadm cluster, built by Ansible, for the CKA and to learn what Talos hides.",
    "why": [
      "Talos doesn’t replace Kubernetes. It’s an operating system that runs upstream Kubernetes. k3s is Kubernetes too. The real choice is how the nodes are built and maintained.",
      "Today’s k3s can’t be rebuilt from Git: it was installed by hand, it’s unpinned and it has no backups. It has to be rebuilt whatever is chosen, and nothing on it holds data, so now is the cheapest time.",
      "Talos is immutable and has no SSH, shell or package manager. Each node is one declarative machine config, which fits the rule that configuration lives in code.",
      "An upgrade swaps the whole image and rolls back on its own if the node fails to boot. That removes OS patching on five nodes from a part-time week.",
      "Talos runs the standard components (kube-apiserver, etcd, the controller manager) as separate pieces. k3s bundles them into one binary, so Talos is closer to what kubeadm and the managed services expose."
    ],
    "alternatives": [
      {
        "option": "Keep k3s, pinned and automated",
        "reason": "A defensible answer, and the cheapest. Rejected because it’s still a general-purpose OS to patch, the single binary hides the components, and the roadmap’s Layer 5A is built on Talos."
      },
      {
        "option": "kubeadm on Ubuntu (revision 1’s verdict)",
        "reason": "It’s what the CKA tests. But a permanent kubeadm cluster means patching five operating systems and running upgrades by hand for two years. The learning moves to a throwaway lab instead, where it costs nothing to break."
      },
      {
        "option": "RKE2",
        "reason": "Hardened, CIS-oriented and longer-supported. It’s the named fallback if Talos’s four-month cadence can’t be kept. Not first choice because it still leaves an OS to manage."
      },
      {
        "option": "Managed AKS full time",
        "reason": "Compute billed by the hour, around the clock, breaks the £50 cap. AKS is used in short sessions instead (D-17)."
      }
    ],
    "tradeoffs": [
      "Short support window: each Talos minor is supported only until the next one ships, about every four months. That forces a quarterly upgrade slot of about four hours.",
      "One vendor (Sidero Labs). The exit is any conformant distribution, because the workloads are plain manifests in Git.",
      "No shell to debug with. You need talosctl, which is unfamiliar to most teams.",
      "It hides kubeadm internals such as certificates, the control-plane join and the etcd restore steps. The kubeadm lab exists to expose them."
    ],
    "failureModes": [
      {
        "risk": "Upgrade windows missed, cluster falls out of support",
        "control": "Review trigger: two missed windows in a row reopens the choice"
      },
      {
        "risk": "talosconfig or the secrets bundle is lost, so the cluster can’t be managed",
        "control": "Copies kept in Key Vault and offline"
      },
      {
        "risk": "etcd on a slow disk loses its leader",
        "control": "fio test before cut-over: 99th-percentile fdatasync under 10 ms with the other VMs running"
      },
      {
        "risk": "The host fails, taking all three control planes with it",
        "control": "Rebuild from Git and backups, with a 4-hour target that is unproven until the drill"
      }
    ],
    "build": [
      "Image from Talos Image Factory, VMs from the bpg/proxmox provider, machine config from the Talos OpenTofu provider",
      "Cilium installed in place of flannel and kube-proxy",
      "Argo CD bootstrapped once, then manages itself (D-18)",
      "Cut-over: workers start at 8 GB while both clusters run (about 102 GB together), then go to 16 GB once k3s is gone",
      "Kubernetes version rule: the newest minor that Talos, Cilium and Argo CD all list as tested. That was 1.36 on 21 December 2026, although 1.38 was out"
    ]
  },
  {
    "id": "d-02",
    "code": "D-02",
    "layer": "Cloud",
    "title": "Homelab first, cloud for what must survive",
    "status": "today",
    "today": "Proxmox runs everything. Azure holds a landing zone in a learning tenant that is being retired. AKS runs only in sessions.",
    "target": "Steps 2–3: a new tenant, with persistent = light and ephemeral = heavy",
    "verdict": "Always-on compute runs on the Proxmox host. Azure holds only what must outlive the host (state, secrets, backups) plus AKS sessions that delete themselves. The cap is £50 a month all-in, with an Azure budget of £15.",
    "why": [
      "Compute billed by the hour and left running is what breaks a small budget. Storage and Key Vault cost about £1–2 a month.",
      "The host costs about £15–22 a month in electricity (an estimate from 80–120 W at 25p/kWh, not yet measured).",
      "State and backups go off the host, because a backup stored on the machine it protects isn’t disaster recovery."
    ],
    "alternatives": [
      {
        "option": "All in Azure",
        "reason": "Realistic for an employer, but impossible inside £50 with a cluster that runs around the clock."
      },
      {
        "option": "All at home",
        "reason": "Free, but it shows no cloud identity, policy or landing-zone skills, and backups would share a fate with the host."
      }
    ],
    "tradeoffs": [
      "The host is a single point of failure for everything that runs.",
      "A homelab isn’t an enterprise estate, so cloud skills have to be shown through IaC and short sessions."
    ],
    "failureModes": [
      {
        "risk": "An AKS cluster is forgotten and keeps billing",
        "control": "An Azure Automation runbook every 3 hours deletes expired clusters, so one lives about 7 hours at most"
      },
      {
        "risk": "Spend runs away",
        "control": "Budget alerts at 50%, 80% and 100% of £15. A budget is only an alarm: Azure doesn’t stop resources, and cost data can lag by a day or more"
      },
      {
        "risk": "Cloud LLM spend",
        "control": "Capped at the provider"
      }
    ],
    "build": [
      "Rule 4: AKS, VPN Gateway, Azure Firewall, Bastion, NAT Gateway, Application Gateway, Defender plans and GPU SKUs are never persistent",
      "Log Analytics capped at 0.1 GB a day, inside the 5 GB free allowance"
    ]
  },
  {
    "id": "net",
    "code": "D-19",
    "layer": "Cloud",
    "title": "Hub-and-spoke, with a firewall that exists only in sessions",
    "status": "planned",
    "today": "Hub and spoke in the learning tenant, with the firewall and gateway subnets reserved but empty.",
    "target": "Step 3, months 4–6: rebuilt in the new tenant, with firewall and private-endpoint sessions",
    "verdict": "Hub-and-spoke, not Virtual WAN. The networks, peering, NSGs and a route table that sends all spoke traffic to the firewall’s address are always on, because they cost nothing idle. Azure Firewall Basic, a private endpoint with its DNS zone and a test VM exist only during sessions of at most four hours. When the firewall is gone, the spoke has no way out.",
    "why": [
      "Two networks in one region don’t need a managed transit hub.",
      "Hub-and-spoke costs nothing while idle, and the address plan already reserves the firewall and gateway subnets.",
      "The firewall is charged by the hour from the moment it exists, so a permanent one would break the budget.",
      "It fails closed: the route still points at the firewall’s address after it is deleted, so nothing gets out."
    ],
    "alternatives": [
      {
        "option": "Virtual WAN",
        "reason": "Earns its price with many sites or regions. The ADR compares the two with real figures, and one Virtual WAN session is in Stretch."
      },
      {
        "option": "Permanent firewall and private endpoints (the CAF reference shape)",
        "reason": "The right answer when something permanent runs in the spoke. Here it’s a recorded departure, with that as the review trigger."
      },
      {
        "option": "NAT Gateway for outbound",
        "reason": "Never persistent under the budget rules, and it gives egress without inspection."
      }
    ],
    "tradeoffs": [
      "The spoke has no internet outside a session.",
      "The platform Key Vault keeps its public endpoint, limited by firewall rules, because the homelab has no private path into Azure. A site-to-site VPN from pfSense is in Stretch.",
      "The firewall must sit in the hub’s resource group, so teardown needs a custom role instead of deleting a whole group.",
      "The Basic firewall needs an AzureFirewallManagementSubnet, which has to be added."
    ],
    "failureModes": [
      {
        "risk": "A firewall is left running",
        "control": "The same timer that removes AKS uses the expires-at tag. Its custom role can delete only firewalls and public addresses. Both deletion paths are proved with a cheap public address first"
      },
      {
        "risk": "A session costs more than planned",
        "control": "Read the current price first and shorten any session that would pass £10. At most one network session a month"
      },
      {
        "risk": "The route no longer matches the firewall",
        "control": "After each creation the pipeline checks the route against the firewall’s address"
      },
      {
        "risk": "Session resources show up as drift",
        "control": "They have their own OpenTofu root"
      }
    ],
    "build": [
      "Always on: hub and spoke networks, peering, NSGs, a route table to the firewall’s address",
      "Sessions: Firewall Basic with its policy in code, a private endpoint for a session storage account with its private DNS zone, one small VM with no public address",
      "Proof (month 6, every session): an allowed name works, an unlisted one is refused and logged, storage answers only on its private address, and with the firewall deleted nothing gets out",
      "AKS keeps its own outbound path, so AKS sessions don’t need the firewall"
    ]
  },
  {
    "id": "identity",
    "code": "ID",
    "layer": "Security",
    "title": "Hybrid identity with Conditional Access and PIM",
    "status": "planned",
    "today": "Learning tenant with security defaults. No Conditional Access, PIM or synced domain",
    "target": "Step 4, months 7–9, in the new tenant against a lab domain with synthetic users",
    "verdict": "Entra Cloud Sync from a lab domain, one OU only, with password hash sync. Administrators are cloud-only and never synced. Conditional Access in Terraform: phishing-resistant sign-in for admins, MFA for everyone, legacy protocols blocked. PIM makes roles eligible and time-limited. Two emergency accounts with their own hardware keys, excluded from policies that could block them, raise an alert on every use.",
    "why": [
      "Identity is the real perimeter in Azure, and it’s what Azure roles are interviewed on.",
      "Password hash sync means cloud sign-in still works when the lab is off.",
      "Cloud-only admins mean a compromised domain controller can’t lead to the tenant.",
      "PIM removes standing privilege: a stolen admin session expires."
    ],
    "alternatives": [
      {
        "option": "Pass-through authentication or federation",
        "reason": "Cloud sign-in would depend on the lab being up, and federation adds servers."
      },
      {
        "option": "Entra Connect Sync",
        "reason": "The heavier full sync engine. Cloud Sync is lighter and enough for one OU."
      },
      {
        "option": "Security defaults only",
        "reason": "Free, but no conditional rules and no PIM. It’s the written exit if the licence lapses."
      }
    ],
    "tradeoffs": [
      "Licences: Conditional Access needs Entra ID P1 and PIM needs P2 for every account they cover. Drills run in one free P2 trial, then one P2 licence is kept for the admin account, about £8 a month.",
      "The sync agent needs Windows Server with the desktop. An agent that stays off for about ten days is removed, so the lab runs weekly in months 7–9.",
      "Sentinel and paid Defender plans stay out. They’re design topics, not running services."
    ],
    "failureModes": [
      {
        "risk": "A bad Conditional Access policy locks everyone out",
        "control": "Prove both emergency accounts first. Create policies in report-only mode and read the results. Turn off security defaults and enforce in one sitting, then test an emergency account again"
      },
      {
        "risk": "The P2 licence lapses",
        "control": "PIM removes eligible assignments, and policies can’t be edited. Before the trial ends, give the admin a permanent role, delete the policies and turn security defaults back on"
      }
    ],
    "build": [
      "The Entra root runs from the workstation, because it can lock everyone out",
      "Proof by month 9: a weaker admin sign-in refused, a PIM role gone after it expires, an emergency sign-in that raises an alert, and a synced user signing in with the domain controller off",
      "Lab domain built by Ansible"
    ]
  },
  {
    "id": "d-01",
    "code": "D-01",
    "layer": "Cloud",
    "title": "OpenTofu with state in Azure Storage",
    "status": "review",
    "today": "Terraform with azurerm 3.x in the learning tenant. Pipeline fixes are in review.",
    "target": "Step 3, months 4–6: Entra-authenticated state, one container per root, azurerm 5.x",
    "verdict": "Apply with OpenTofu, and test modules with both OpenTofu and Terraform. State lives in Azure Storage with Entra authentication, shared keys disabled and one container per root. No client-side state encryption.",
    "why": [
      "No static backend credential: access is by identity, not by an account key.",
      "A container per root lets each CI identity see only its own state. The plan identity can’t read the Cloudflare state, which holds the tunnel secret.",
      "OpenTofu keeps an open licence after Terraform moved to the BSL. Testing modules on both keeps the exit open.",
      "Client-side encryption, which only OpenTofu offers, would tie the state to one tool and one key. It’s protected at the storage layer instead."
    ],
    "alternatives": [
      {
        "option": "Terraform Cloud or HCP",
        "reason": "Another SaaS trust root and token, and limits on the free tier."
      },
      {
        "option": "Cloudflare R2 (the roadmap’s first idea)",
        "reason": "Needs a stored token. Azure Storage can use OIDC."
      }
    ],
    "tradeoffs": [
      "Two tools to test against.",
      "Anyone with blob read on a container can read secrets in that state, hence one container per root."
    ],
    "failureModes": [
      {
        "risk": "State lock stuck after a failed run",
        "control": "Break the blob lease by hand, after checking that nothing is running"
      },
      {
        "risk": "Drift from hand changes",
        "control": "Weekly read-only plan"
      },
      {
        "risk": "State deleted or overwritten",
        "control": "Revision 5: blob versioning and 30-day soft delete on the state account, with a restore test"
      }
    ],
    "build": [
      "The bootstrap root runs first with local state, then migrates into the account it created",
      "Partial backend config in git-ignored *.tfbackend files",
      "A pre-commit check rejects GUIDs outside an allow-list"
    ]
  },
  {
    "id": "d-16",
    "code": "D-16",
    "layer": "Delivery",
    "title": "CI signs in to Azure with OIDC, one identity per job",
    "status": "review",
    "today": "One service principal for CI. Moving to OIDC removes the stored credential.",
    "target": "Step 3, months 4–6: six identities, OIDC federated credentials, nothing in CI can grant roles",
    "verdict": "GitHub OIDC federated credentials, with one identity per trigger: Plan (pull requests, read-only), Apply (main, through a protected environment), Homelab (private repo), Azure DevOps plan (read-only), Teardown (Azure Automation), and Bootstrap (by hand, the only one that can grant roles).",
    "why": [
      "Removes ARM_CLIENT_SECRET, so there’s no long-lived secret to leak.",
      "Each trigger gets the least it needs. A pull request can only read.",
      "No CI identity can create role assignments, which cuts off privilege escalation through the pipeline."
    ],
    "alternatives": [
      {
        "option": "One service principal with Contributor",
        "reason": "Simple, but every PR would run with write access. Contributor also can’t write policy, so the apply would fail anyway."
      },
      {
        "option": "Managed identity on a self-hosted runner",
        "reason": "Ties the identity to a machine that pull-request code could reach."
      }
    ],
    "tradeoffs": [
      "Bootstrap stays manual, run from the workstation.",
      "More identities and federated subjects to keep exactly right."
    ],
    "failureModes": [
      {
        "risk": "Contributor can’t apply the policy module",
        "control": "Apply also gets Resource Policy Contributor on the landing-zone resource group"
      }
    ],
    "build": [
      "Plan: Reader on the landing-zone and AKS resource groups, read on their state containers, no lock",
      "Apply: Contributor + Resource Policy Contributor on the landing zone, Contributor on the AKS resource group",
      "Bootstrap creates resource groups, role assignments, the state account and the issuer account",
      "Azure DevOps plan: the same read-only rights as Plan, signed in by workload identity federation. It never applies",
      "Teardown: Contributor on the AKS and network-session groups, plus a custom role that can delete only firewalls and public addresses in the landing-zone group"
    ]
  },
  {
    "id": "runner",
    "code": "Ops",
    "layer": "Delivery",
    "title": "Private pipeline and self-hosted runner for the homelab",
    "status": "planned",
    "today": "No pipeline reaches the homelab. Ansible and the cluster installs run by hand",
    "target": "Step 2, months 1–3: private bls-ops repo with its runner VM",
    "verdict": "A small private repo, bls-ops, holds the real inventory and the workflows that change the homelab. Its runner VM connects out to GitHub, checks out the public repo’s protected main at a fixed commit, and makes changes only by manual dispatch.",
    "why": [
      "GitHub warns against self-hosted runners on public repos, because a fork’s pull request could run code on them.",
      "Required reviewers on private repos need the Enterprise plan, so a manual dispatch after reading the last check is the approval gate.",
      "Roles and modules stay public, so the work is visible. Only the inventory and the trigger are private."
    ],
    "alternatives": [
      {
        "option": "Run Ansible from the laptop",
        "reason": "No schedule, no drift checks and no audit trail, which is the manual habit this design is meant to remove."
      },
      {
        "option": "A pull model (ansible-pull on each VM)",
        "reason": "Viable, and it’s the fallback if GitHub starts charging for self-hosted runners."
      }
    ],
    "tradeoffs": [
      "The proof is private, so sanitised run records go in docs/runs/ in the public repo.",
      "The runner becomes one of the most sensitive machines."
    ],
    "failureModes": [
      {
        "risk": "The runner breaks itself",
        "control": "It can’t rebuild itself. Its role is applied from the workstation as part of the recovery drill"
      }
    ],
    "build": [
      "Checks on a schedule, changes by dispatch",
      "Cloudflare and GitHub tokens on the runner are read-only",
      "Run records: commit, times, result, change counts, plus three lines on what you predicted, what differed and why"
    ]
  },
  {
    "id": "d-18",
    "code": "D-18",
    "layer": "Delivery",
    "title": "Argo CD manages itself; ApplicationSet targets by label",
    "status": "planned",
    "today": "Argo CD installed by hand and not yet managed from Git. One ApplicationSet targets every cluster.",
    "target": "Step 6, months 13–16: Argo CD self-managed from a pinned chart, with one AppProject per domain",
    "verdict": "Argo CD manages itself from a pinned chart, with values, RBAC and Entra SSO in Git. One AppProject per domain. ApplicationSets select clusters by label, and each workload lists its targets. Break-glass is argocd login --core.",
    "why": [
      "The GitOps control plane is the one thing not in Git today. That’s the biggest drift risk. It stays that way until month 16.",
      "With every workload going to every cluster, a short-lived AKS would receive the homelab stack.",
      "Pull-based GitOps means the cluster credentials never leave the cluster, and CI holds no kubeconfig."
    ],
    "alternatives": [
      {
        "option": "Flux",
        "reason": "Equally valid. Argo CD was chosen for its UI and multi-cluster ApplicationSets, which are easier to demo and match common job adverts."
      },
      {
        "option": "Push from CI with kubectl or helm",
        "reason": "CI would need cluster credentials, and nothing reconciles drift."
      }
    ],
    "tradeoffs": [
      "A bad commit to Argo CD’s own config can lock you out, hence break-glass.",
      "Argo CD upgrades are always merged by hand."
    ],
    "failureModes": [
      {
        "risk": "A bad commit on main is auto-applied",
        "control": "main requires a PR and passing checks. cloudflared has auto-sync off so a bad commit can’t delete the tunnel"
      },
      {
        "risk": "An Application hangs deleting a cluster that no longer exists",
        "control": "The AKS ApplicationSet sets preserveResourcesOnDeletion"
      }
    ],
    "build": [
      "OpenGitOps v1.0.0: declarative, versioned, pulled automatically, continuously reconciled"
    ]
  },
  {
    "id": "d-11",
    "code": "D-11",
    "layer": "Security",
    "title": "External Secrets + Key Vault with workload identity",
    "status": "planned",
    "today": "Sealed Secrets, sealed per cluster. A full restore on a new cluster has never been tested",
    "target": "Step 6, months 13–16: External Secrets Operator reading Key Vault through workload identity federation",
    "verdict": "Replace Sealed Secrets with External Secrets Operator reading Azure Key Vault, authenticated by workload identity federation, so there’s no cloud credential in the cluster. deletionPolicy: Retain.",
    "why": [
      "A Sealed Secret only decrypts on the cluster it was sealed for, so it can’t follow a workload to AKS.",
      "One store for the homelab and AKS, so a rotation happens in one place.",
      "Running workloads keep their synced secrets if Azure is unreachable."
    ],
    "alternatives": [
      {
        "option": "HashiCorp Vault",
        "reason": "Another stateful system to run, unseal and back up on a part-time week. It’s also under the BSL."
      },
      {
        "option": "Keep Sealed Secrets",
        "reason": "Works for one cluster. The key backup is a single point of failure, and the restore is untested."
      },
      {
        "option": "Secrets Store CSI driver",
        "reason": "The named exit. It mounts files instead of creating Secrets, which fewer charts expect."
      }
    ],
    "tradeoffs": [
      "Changing a secret depends on Azure.",
      "External Secrets changes fast and only its latest minor is supported. It’s upgraded every window."
    ],
    "failureModes": [
      {
        "risk": "Azure outage",
        "control": "Retain keeps synced secrets. Proof: block Azure egress for an hour"
      },
      {
        "risk": "The cluster is rebuilt with a new service-account signing key",
        "control": "Federation breaks. The key is kept in Key Vault and offline"
      }
    ],
    "build": [
      "The cluster’s service-account issuer publishes its discovery document and JWKS to a dedicated storage account",
      "An Entra federated credential trusts that issuer, with the subject system:serviceaccount:namespace:name",
      "ESO exchanges the pod’s projected token for an Azure token. No client secret anywhere",
      "Secret values are typed into Key Vault by hand on rotation. They never touch Git"
    ]
  },
  {
    "id": "d-09",
    "code": "D-09",
    "layer": "Security",
    "title": "Default-deny network, and no policy engine yet",
    "status": "planned",
    "today": "NetworkPolicy in the gateway namespace only. No admission policy yet.",
    "target": "Step 6, months 13–16: Cilium cluster-wide default-deny, restricted pod security, ValidatingAdmissionPolicy",
    "verdict": "One Cilium cluster-wide default-deny for application namespaces, with explicit allows next to each workload. No policy engine yet: Pod Security Admission and ValidatingAdmissionPolicy cover today’s needs. Add Kyverno, with ImageValidatingPolicy only, when signed images exist (months 19–21). Rego stays in CI through Conftest.",
    "why": [
      "Partial coverage gives false assurance, so the default must be deny everywhere.",
      "Built-in controls need no admission webhook, and a webhook can block a cold start.",
      "Kyverno’s older ClusterPolicy type is deprecated, so starting on it would build in a migration."
    ],
    "alternatives": [
      {
        "option": "Gatekeeper (PR 32)",
        "reason": "Dropped. Rego in-cluster adds a webhook for rules the built-in controls already cover."
      },
      {
        "option": "Kyverno from day one",
        "reason": "Nothing to verify until images are signed."
      }
    ],
    "tradeoffs": [
      "The cluster-wide default-deny is Cilium-specific. Only that policy needs rewriting to leave, because the per-workload allows are standard NetworkPolicy."
    ],
    "failureModes": [
      {
        "risk": "Default-deny breaks DNS",
        "control": "DNS is allowed explicitly"
      },
      {
        "risk": "A policy quietly stops working",
        "control": "A nightly probe pod in each namespace tries DNS, the internet, LiteLLM and the node metadata address. Only the allowed paths may work"
      }
    ],
    "build": [
      "Pod Security Admission: restricted for application namespaces (revision 5). Talos enforces baseline by default",
      "kube-bench on Talos and the kubeadm lab, with Talos’s documented false positives skipped (revision 5)"
    ]
  },
  {
    "id": "d-08",
    "code": "D-08",
    "layer": "Application",
    "title": "LLM gateway: fix now, replace with Go later",
    "status": "review",
    "today": "FastAPI gateway in front of LiteLLM and Ollama. Hardening fixes are in review.",
    "target": "Now: fixes. Step 8, months 19–21: Go gateway with per-key rate limits",
    "verdict": "Harden the current FastAPI gateway now: strict key checks, LiteLLM behind it with a master key and no database or Redis, reachable only from the gateway. In months 19–21 a Go gateway replaces FastAPI and applies per-key rate limits. Spend is capped at the provider.",
    "why": [
      "LiteLLM’s key check had a pre-login SQL injection in 2026 (CVE-2026-42208), so it shouldn’t be the edge.",
      "A master key needs no Postgres. That was tested on LiteLLM 1.114.2.",
      "The Redis cache was configured under the wrong key, so it never ran."
    ],
    "alternatives": [
      {
        "option": "Expose LiteLLM with virtual keys, Postgres and Redis (revision 1)",
        "reason": "Puts the CVE’s code path at the edge and adds a database, to remove a bug that takes a few lines to fix."
      },
      {
        "option": "Keep FastAPI",
        "reason": "Fine for now. Go gives a small static image worth signing and is where the roadmap goes."
      }
    ],
    "tradeoffs": [
      "Owning a gateway means maintaining code.",
      "LiteLLM releases security fixes often, so it’s a review trigger: remove it if only one provider is in use by month 21."
    ],
    "failureModes": [
      {
        "risk": "Cost runaway",
        "control": "A spend cap at the provider"
      }
    ],
    "build": [
      "Unit tests for blank, wrong and malformed keys, then the same requests against the live endpoint"
    ]
  },
  {
    "id": "d-14",
    "code": "D-14",
    "layer": "Cluster",
    "title": "Storage and recovery: Proxmox CSI and Velero",
    "status": "planned",
    "today": "No persistent volumes yet. Nothing stateful runs on the cluster.",
    "target": "Step 6, months 13–16: Proxmox CSI on SSD, Velero to Azure Blob, encrypted etcd snapshots, timed restore",
    "verdict": "Proxmox CSI for volumes, on the SSD pool only. Velero file-level backup to Azure Blob, with our own repository password. No CSI snapshots. etcd snapshots are encrypted before upload, and the backup account keeps deleted blobs for 14 days.",
    "why": [
      "Longhorn or Ceph replicas on one host add no resilience.",
      "CSI snapshots need root@pam, which would undo removing root from automation (D-04).",
      "Off-host copies are the only real disaster recovery."
    ],
    "alternatives": [
      {
        "option": "Longhorn",
        "reason": "Listed in old docs but never deployed. Replication across VMs on one disk is false safety."
      },
      {
        "option": "Rook-Ceph",
        "reason": "Heavy for one host, and the same false safety."
      }
    ],
    "tradeoffs": [
      "Recovery from host loss is a rebuild, not a failover.",
      "Proxmox CSI is mostly one maintainer, so it’s a review trigger."
    ],
    "failureModes": [
      {
        "risk": "Velero password lost",
        "control": "Backups become unreadable. Keep it in Key Vault and offline"
      }
    ],
    "build": [
      "Recovery targets: one node lost, no API outage. Cluster lost, rebuilt within 4 hours with at most 24 hours of data lost. All are targets until drilled",
      "HDD holds only Proxmox backups of VMs that can’t be rebuilt from Git, such as pfSense"
    ]
  },
  {
    "id": "d-12",
    "code": "D-12",
    "layer": "Edge",
    "title": "Cloudflare Tunnel and Access, applied from the workstation",
    "status": "today",
    "today": "Cloudflare Tunnel with hardened cloudflared, and Cloudflare Access in front of every surface. Entra ID login is next.",
    "target": "Step 1 onwards: Terraform owns ingress, with Entra ID login and MFA",
    "verdict": "Keep Cloudflare Tunnel and Access. Terraform owns ingress, cloudflared runs with a token only, login is through Entra ID with MFA, and it’s applied from the workstation with a weekly read-only drift check.",
    "why": [
      "Outbound-only tunnel, so no inbound ports at home.",
      "Two sources of ingress truth today means drift.",
      "Cloudflare has no OIDC login for CI. A CI apply would need a stored token that can rewrite access rules."
    ],
    "alternatives": [
      {
        "option": "Port-forward through pfSense to an ingress controller",
        "reason": "Exposes the home IP and the cluster edge."
      },
      {
        "option": "Tailscale or a VPN only",
        "reason": "Fine for the operator, but no public demo for reviewers."
      }
    ],
    "tradeoffs": [
      "Proprietary edge. The exit is a VPN through pfSense, and the public demo goes offline."
    ],
    "failureModes": [
      {
        "risk": "A bad commit deletes the tunnel",
        "control": "cloudflared auto-sync off"
      }
    ],
    "build": [
      "Provider 5.x, with resource renames expected",
      "Tunnel secret kept out of the plan identity’s reach"
    ]
  },
  {
    "id": "d-17",
    "code": "D-17",
    "layer": "Cloud",
    "title": "Ephemeral AKS with a 4-hour TTL",
    "status": "planned",
    "today": "AKS torn down. It used kubenet, was registered with Argo CD by hand, and wasn’t attached to the hub",
    "target": "Step 5, months 10–12: first sessions on their own. Step 7, months 17–18: AKS joins Argo CD through Key Vault",
    "verdict": "AKS only in sessions: Azure CNI Overlay, workload identity, its own subnet and NSG, an expires-at tag, and a 4-hour TTL enforced by an Azure Automation runbook every 3 hours. The first sessions (months 10–12) stand alone, with a node pool upgrade under load. From months 17–18, Argo CD learns about each cluster through a registration vault and External Secrets.",
    "why": [
      "Kubenet retires on 31 March 2028, before the sessions are due.",
      "The workload subnet denies all outbound, so AKS nodes couldn’t start there.",
      "Homelab Argo CD otherwise has no way to learn about a new cluster.",
      "The first session doesn’t need the Talos cluster, so it doesn’t wait for it."
    ],
    "alternatives": [
      {
        "option": "Permanent small AKS",
        "reason": "Breaks the budget."
      },
      {
        "option": "kind or k3d in CI",
        "reason": "Free, but it doesn’t show cloud identity, networking or managed upgrades."
      }
    ],
    "tradeoffs": [
      "Sessions need about 10 runs of 4 hours a month, budgeted at £2–4.",
      "A new subscription may start with a low vCPU quota, so check it first."
    ],
    "failureModes": [
      {
        "risk": "Teardown fails",
        "control": "An alert fires. A cluster lives about 7 hours at most"
      },
      {
        "risk": "A stale vault entry is soft-deleted",
        "control": "The workflow recovers it before writing"
      }
    ],
    "build": [
      "Proof by month 12: a node pool upgraded under load with no failed requests, then the timer deletes the cluster",
      "The permanent empty AKS resource group keeps its role assignments, which CI can’t recreate",
      "The cluster secret uses deletionPolicy: Delete, so the registration disappears with the vault entry"
    ]
  },
  {
    "id": "aws",
    "code": "AWS",
    "layer": "Cloud",
    "title": "One EKS session, signed in with OIDC",
    "status": "planned",
    "today": "No AWS",
    "target": "Step 8, months 19–21: one session",
    "verdict": "One session proves the pipeline and charts aren’t tied to Azure. GitHub signs in through OIDC to a role limited to this repo’s main environment. The pipeline creates a small EKS cluster, deploys the same chart, and deletes everything in a final step that always runs. The only persistent AWS resource is the role.",
    "why": [
      "UK adverts ask for AWS more than anything else, and AKS alone doesn’t answer that.",
      "Signing in with OIDC repeats the Azure pattern, so there are still no stored keys."
    ],
    "alternatives": [
      {
        "option": "An AWS emulator earlier in the plan",
        "reason": "Moved to Stretch to pay for the identity and automation work."
      },
      {
        "option": "A full AWS landing zone",
        "reason": "Out of budget and hours."
      }
    ],
    "tradeoffs": [
      "One session is not deep AWS experience, and should be presented as exactly that."
    ],
    "failureModes": [
      {
        "risk": "Something is left running",
        "control": "A final always-run delete step, an AWS budget alert, and a check from the homelab runner the next morning, because the Azure timer can’t see AWS"
      }
    ],
    "build": [
      "Proof by month 21: OIDC to AWS, one EKS cluster running the same chart, deleted in the same run, and an empty leak check the next morning"
    ]
  },
  {
    "id": "d-10",
    "code": "D-10",
    "layer": "Operations",
    "title": "Alerting with an external watchdog",
    "status": "planned",
    "today": "Prometheus rules only. No paging yet, and metrics are ephemeral.",
    "target": "Months 7–9: first SLO and burn-rate alert. Step 6: Alertmanager with a dead-man’s switch. Months 22–24: logs, traces, more SLOs",
    "verdict": "Turn Alertmanager on. Critical alerts go to one channel, and a watchdog alert reports to a heartbeat service outside the house. One SLO with a burn-rate alert arrives in months 7–9. Logs, traces and more SLOs come in months 22–24.",
    "why": [
      "A dead host can’t send its own alert.",
      "Alerts nobody receives aren’t monitoring."
    ],
    "alternatives": [
      {
        "option": "Grafana Cloud free tier for everything",
        "reason": "Possible later. It moves data off-site and adds a vendor."
      }
    ],
    "tradeoffs": [
      "One more external dependency, the heartbeat service."
    ],
    "failureModes": [
      {
        "risk": "The whole host dies",
        "control": "The heartbeat stops, and the external service alerts"
      },
      {
        "risk": "Alert fatigue",
        "control": "Critical alerts only, to one channel"
      }
    ],
    "build": [
      "Audit alerts for a shell in a pod or a new admin role binding within five minutes (month 24)"
    ]
  },
  {
    "id": "d-03",
    "code": "D-03",
    "layer": "Hosts",
    "title": "Ansible and Packer for every machine that isn’t Talos",
    "status": "planned",
    "today": "One hardening role in two copies that have drifted apart. The VM template was built by hand. No Molecule, no Packer",
    "target": "Step 2, months 1–3: roles, Molecule, Ubuntu template, runner. Windows DC by month 9. Patching and VM drift checks by month 12",
    "verdict": "Five tested roles: Linux baseline, Ollama, automation runner, kubeadm node and Windows domain controller. Packer templates are rebuilt monthly with the same roles. Weekly check-and-diff drift runs, and monthly batched patching that stops on the first failure. Proxmox is reached through a scoped API token, with no root password.",
    "why": [
      "Talos removes OS work from the cluster, so the automation experience moves to a real fleet where it’s worth doing.",
      "The root password is the largest homelab blast radius.",
      "Two copies of one role already drifted. One repo of tested roles fixes that."
    ],
    "alternatives": [
      {
        "option": "Cloud-init only",
        "reason": "Fine for first boot, but no drift detection or ongoing configuration."
      },
      {
        "option": "Salt or Puppet",
        "reason": "Agents to run. Ansible is agentless and in more job adverts."
      }
    ],
    "tradeoffs": [
      "More machines mean more to patch, so two missed monthly patch runs trigger a review."
    ],
    "failureModes": [
      {
        "risk": "A patch breaks a host",
        "control": "Snapshot first, health check after each host, stop on failure"
      },
      {
        "risk": "Hand changes drift",
        "control": "The weekly check reports it, and the pipeline corrects it"
      }
    ],
    "build": [
      "Molecule: second converge reports changed=0",
      "OpenSCAP scan of the template before and after the role, failing the build below the agreed score",
      "Windows: empty VM to domain controller with synthetic users over WinRM and Kerberos"
    ]
  },
  {
    "id": "d-15",
    "code": "D-15",
    "layer": "Delivery",
    "title": "Supply chain: pin now, sign later",
    "status": "planned",
    "today": "Images and actions pinned by tag. Digests and commit SHAs are next.",
    "target": "Step 1: digests, Renovate, actions pinned by SHA. Step 8, months 19–21: build, SBOM, sign, verify",
    "verdict": "Pin images by digest and actions by SHA now, with Renovate opening updates. Build, sign and verify images when the Go gateway exists, then enforce signatures with Kyverno ImageValidatingPolicy.",
    "why": [
      "Mutable tags mean the cluster can run something nobody reviewed.",
      "The only image built here today is being retired, so signing it now is wasted effort."
    ],
    "alternatives": [
      {
        "option": "Sign everything today",
        "reason": "It would sign an image with months to live."
      }
    ],
    "tradeoffs": [
      "Renovate noise. Patches merge after CI and a seven-day wait, security fixes skip the wait, and Cilium, Argo CD and External Secrets are always merged by hand."
    ],
    "failureModes": [
      {
        "risk": "A bad patch cuts off access",
        "control": "Critical components need a manual merge"
      }
    ],
    "build": [
      "Revision 5: SLSA Build L2 with an SBOM per image, provenance checked at admission. L3 optional with an isolated reusable workflow"
    ]
  },
  {
    "id": "cicd",
    "code": "CI",
    "layer": "Delivery",
    "title": "Three CI tools, one applier",
    "status": "progress",
    "today": "GitHub Actions only. The GitLab mirror and pipeline are in review (PR 41, ADR-028 proposed), and Semgrep scanning is being added",
    "target": "GitLab verify and build next. Azure DevOps plan pipeline in step 5, months 10–12",
    "verdict": "GitHub Actions is the only system that applies changes. GitLab CI only verifies and builds (lint, Terraform and OpenTofu validate, Checkov, Trivy, Semgrep) and holds no infrastructure credentials. One Azure DevOps pipeline runs the landing-zone plan with the read-only identity and never applies.",
    "why": [
      "Two systems applying to the same state could race. One applier means one set of powerful credentials.",
      "It shows the same delivery pattern in the three tools that UK adverts ask for, without three routes to production."
    ],
    "alternatives": [
      {
        "option": "Apply from GitLab too",
        "reason": "Two appliers could race for the same state, and the credentials would be duplicated. GitLab Free also lacks protected environments and deploy approvals."
      },
      {
        "option": "Move everything to GitLab",
        "reason": "Loses GitHub OIDC, rulesets and the registry that are already set up."
      }
    ],
    "tradeoffs": [
      "The pipelines can drift in what they check.",
      "Mirroring adds a moving part: a GitHub workflow pushes to GitLab."
    ],
    "failureModes": [
      {
        "risk": "GitLab and GitHub disagree about a check",
        "control": "GitHub’s required checks gate the merge, and GitLab’s result is advisory"
      }
    ],
    "build": [
      "GitLab is filled by a mirror workflow from GitHub",
      "Security jobs in .gitlab/ci/security.yml",
      "Azure DevOps signs in through workload identity federation"
    ]
  }
];

export const STANDARDS: Standard[] = [
  {
    "framework": "Azure Well-Architected",
    "area": "Cost Optimisation",
    "status": "designed",
    "note": "Budget alarm, ephemeral heavy resources, TTL runbook, free-tier logging caps"
  },
  {
    "framework": "Azure Well-Architected",
    "area": "Security",
    "status": "designed",
    "note": "OIDC per job, least privilege, Key Vault, trust resource group, no inbound ports"
  },
  {
    "framework": "Azure Well-Architected",
    "area": "Operational Excellence",
    "status": "designed",
    "note": "Everything in code, GitOps, weekly drift checks, recorded runs"
  },
  {
    "framework": "Azure Well-Architected",
    "area": "Reliability",
    "status": "departure",
    "note": "Single host and single region by budget. RTO and RPO are stated and drilled instead of claiming HA"
  },
  {
    "framework": "Azure Well-Architected",
    "area": "Performance Efficiency",
    "status": "planned",
    "note": "Capacity is planned (fio, CPU weights). The first SLO with a burn-rate alert comes in months 7–9, but no load-test results are planned before month 22"
  },
  {
    "framework": "Cloud Adoption Framework",
    "area": "Landing zone (Ready)",
    "status": "departure",
    "note": "Hub-and-spoke in one subscription. Policy sits on the landing-zone resource group with no management groups, and the firewall and private endpoints exist only during sessions. Both are recorded departures, with the trigger that would reverse each"
  },
  {
    "framework": "Cloud Adoption Framework",
    "area": "Govern",
    "status": "designed",
    "note": "Allowed locations, required tags, budgets, all in code"
  },
  {
    "framework": "Microsoft Zero Trust · NCSC principles 9–10",
    "area": "Identity as the perimeter",
    "status": "designed",
    "note": "Conditional Access with phishing-resistant admin sign-in, PIM for time-limited roles, cloud-only admins, emergency access with alerts, federated workload identities. Months 7–9"
  },
  {
    "framework": "NIST CSF 2.0 · ISO/IEC 27001:2022 Annex A · NCSC CAF",
    "area": "Control mapping",
    "status": "planned",
    "note": "docs/controls.md maps each ADR and marks it designed, built or proven, with a link to a run record for proven. A mapping, not a claim of compliance"
  },
  {
    "framework": "STRIDE threat modelling",
    "area": "Per decision",
    "status": "planned",
    "note": "Every new ADR carries a STRIDE section. Existing ADRs get one when they are next superseded. Open findings stay in the private repo until fixed"
  },
  {
    "framework": "OpenGitOps v1.0.0",
    "area": "Declarative, versioned, pulled, reconciled",
    "status": "designed",
    "note": "Argo CD with self-heal. Today Argo CD itself is outside Git, which is fixed in step 6, months 13–16. cloudflared auto-sync off is a deliberate exception"
  },
  {
    "framework": "CIS Kubernetes Benchmark",
    "area": "Control plane and node settings",
    "status": "designed",
    "note": "Added in revision 5: kube-bench runs on Talos and on the kubeadm lab, with Talos’s documented false positives skipped. Talos meets many controls by default"
  },
  {
    "framework": "CIS Linux benchmark",
    "area": "Host hardening",
    "status": "designed",
    "note": "OpenSCAP scan of each template, with a score gate (month 3)"
  },
  {
    "framework": "Kubernetes Pod Security Standards",
    "area": "Restricted profile",
    "status": "designed",
    "note": "Added in revision 5: restricted for application namespaces. Talos enforces baseline by default. The gateway image moves to a non-root user before cut-over"
  },
  {
    "framework": "SLSA v1.2 Build track",
    "area": "Provenance from a hosted, hardened build",
    "status": "designed",
    "note": "Added in revision 5: Build L2 with an SBOM, provenance checked at admission, L3 optional. Months 11–14"
  },
  {
    "framework": "SLSA v1.2 Source track",
    "area": "Protected history, technical controls, two-party review",
    "status": "departure",
    "note": "main protected with required checks. Two-party review (Source L4) is impossible with one operator, recorded as a departure"
  },
  {
    "framework": "NIST SSDF (SP 800-218 v1.1)",
    "area": "Protect software, produce secure software, respond to vulnerabilities",
    "status": "designed",
    "note": "Branch protection, SHA-pinned actions, Checkov and hadolint in CI, a 7-day target to fix criticals. Semgrep is being added"
  },
  {
    "framework": "NCSC Cloud Security Principles",
    "area": "10 Identity, 11 External interfaces",
    "status": "designed",
    "note": "Entra with MFA, OIDC, tunnel with no inbound ports"
  },
  {
    "framework": "NCSC Cloud Security Principles",
    "area": "12 Secure service administration",
    "status": "designed",
    "note": "Added in revision 5: an operator workstation section and a lost-workstation drill. The workstation holds the most powerful credentials"
  },
  {
    "framework": "NCSC Cloud Security Principles",
    "area": "13 Audit and alerting",
    "status": "planned",
    "note": "Audit alerts within five minutes from month 24. Until then, a stated gap"
  },
  {
    "framework": "NCSC Cloud Security Principles",
    "area": "2 Asset protection and resilience",
    "status": "designed",
    "note": "Encrypted etcd snapshots, soft delete on backups, off-host copies. Revision 5 adds versioning and 30-day soft delete on the state account, with a restore test"
  }
];

export const COMPONENTS: Component[] = [
  {
    "zone": "Delivery and operations",
    "name": "Workstation: bootstrap, Cloudflare, GitHub settings",
    "today": "Operator workstation",
    "target": "Workstation: bootstrap, Cloudflare, GitHub settings",
    "decision": "d-16",
    "isNew": false
  },
  {
    "zone": "Delivery and operations",
    "name": "GitHub: public repo, protected main",
    "today": "GitHub: BLS-platform",
    "target": "GitHub: public repo, protected main",
    "decision": "d-18",
    "isNew": false
  },
  {
    "zone": "Delivery and operations",
    "name": "GitLab: verify + build",
    "today": null,
    "target": "GitLab: verify + build",
    "decision": "cicd",
    "isNew": true
  },
  {
    "zone": "Delivery and operations",
    "name": "AWS: one EKS session",
    "today": null,
    "target": "AWS: one EKS session",
    "decision": "aws",
    "isNew": true
  },
  {
    "zone": "Delivery and operations",
    "name": "Azure DevOps: plan only",
    "today": null,
    "target": "Azure DevOps: plan only",
    "decision": "cicd",
    "isNew": true
  },
  {
    "zone": "Delivery and operations",
    "name": "bls-ops (private)",
    "today": null,
    "target": "bls-ops (private)",
    "decision": "runner",
    "isNew": true
  },
  {
    "zone": "Proxmox host",
    "name": "pfSense rules in Ansible",
    "today": "pfSense (by hand)",
    "target": "pfSense rules in Ansible",
    "decision": "d-03",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "Talos + Cilium · 3 CP + 2 W · OpenTofu",
    "today": "k3s · 3 CP + 2 W · by hand",
    "target": "Talos + Cilium · 3 CP + 2 W · OpenTofu",
    "decision": "d-13",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "Argo CD (self-managed)",
    "today": "Argo CD (by hand)",
    "target": "Argo CD (self-managed)",
    "decision": "d-18",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "External Secrets",
    "today": "Sealed Secrets",
    "target": "External Secrets",
    "decision": "d-11",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "cloudflared ×2",
    "today": "cloudflared ×2",
    "target": "cloudflared ×2",
    "decision": "d-12",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "Go gateway (months 19+)",
    "today": "FastAPI gateway",
    "target": "Go gateway (months 19+)",
    "decision": "d-08",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "LiteLLM, internal",
    "today": "LiteLLM + Redis",
    "target": "LiteLLM, internal",
    "decision": "d-08",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "Alertmanager + watchdog",
    "today": "Prometheus, no alerts",
    "target": "Alertmanager + watchdog",
    "decision": "d-10",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "Proxmox CSI (SSD) · Velero · etcd snapshots",
    "today": "No persistent volumes yet",
    "target": "Proxmox CSI (SSD) · Velero · etcd snapshots",
    "decision": "d-14",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "Cilium default-deny · PSA · VAP",
    "today": "NetworkPolicy in one namespace",
    "target": "Cilium default-deny · PSA · VAP",
    "decision": "d-09",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "Ollama VM, LiteLLM only",
    "today": "Ollama on hypervisor",
    "target": "Ollama VM, LiteLLM only",
    "decision": "d-08",
    "isNew": false
  },
  {
    "zone": "Proxmox host",
    "name": "Runner VM",
    "today": null,
    "target": "Runner VM",
    "decision": "runner",
    "isNew": true
  },
  {
    "zone": "Proxmox host",
    "name": "kubeadm + AD labs",
    "today": null,
    "target": "kubeadm + AD labs",
    "decision": "d-03",
    "isNew": true
  },
  {
    "zone": "Proxmox host",
    "name": "Ansible roles + Packer · drift checks · patching",
    "today": "One hardening role, run by hand",
    "target": "Ansible roles + Packer · drift checks · patching",
    "decision": "d-03",
    "isNew": false
  },
  {
    "zone": "Azure",
    "name": "Trust RG: state · Key Vault · issuer · backups",
    "today": "State account (learning tenant)",
    "target": "Trust RG: state · Key Vault · issuer · backups",
    "decision": "d-01",
    "isNew": false
  },
  {
    "zone": "Azure",
    "name": "Hub-and-spoke landing zone, new tenant",
    "today": "Landing zone (learning tenant)",
    "target": "Hub-and-spoke landing zone, new tenant",
    "decision": "net",
    "isNew": false
  },
  {
    "zone": "Azure",
    "name": "AKS session, 4 h TTL",
    "today": "AKS: torn down",
    "target": "AKS session, 4 h TTL",
    "decision": "d-17",
    "isNew": false
  },
  {
    "zone": "Azure",
    "name": "Automation runbook, every 3 h",
    "today": null,
    "target": "Automation runbook, every 3 h",
    "decision": "d-17",
    "isNew": true
  },
  {
    "zone": "Azure",
    "name": "Hub firewall + private endpoint, sessions",
    "today": null,
    "target": "Hub firewall + private endpoint, sessions",
    "decision": "net",
    "isNew": true
  },
  {
    "zone": "Azure",
    "name": "Entra: Cloud Sync · CA · PIM",
    "today": null,
    "target": "Entra: Cloud Sync · CA · PIM",
    "decision": "identity",
    "isNew": true
  },
  {
    "zone": "Cloudflare edge",
    "name": "Cloudflare Access · Entra MFA",
    "today": "Cloudflare Access",
    "target": "Cloudflare Access · Entra MFA",
    "decision": "d-12",
    "isNew": false
  }
];
