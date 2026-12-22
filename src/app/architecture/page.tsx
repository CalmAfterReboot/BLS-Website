import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { PageShell } from "@/components/layout/PageHeader";
import { DecisionList } from "@/components/architecture/DecisionList";
import { Reveal, ScrollProgress } from "@/components/architecture/Reveal";
import { DecisionBadge, StandardBadge } from "@/components/architecture/StatusBadge";
import { COMPONENTS, DECISIONS, STANDARDS } from "@/data/architecture";
import { PHASES } from "@/data/architecture-phases";

export const metadata = {
  title: "Architecture",
  description:
    "The BLS platform design: what runs today, what is planned, and the reasoning, alternatives and trade-offs behind each decision.",
};

const ZONES = ["Proxmox host", "Azure", "Cloudflare edge", "Delivery and operations"];

const PRINCIPLES = [
  {
    title: "Everything in code",
    body: "Hosts, cluster, cloud and edge are defined in Git and applied by pipelines. Manual steps are named, few, and run from one workstation.",
  },
  {
    title: "Heavy is ephemeral, light is persistent",
    body: "Always-on compute runs on one homelab host. Azure holds only state, secrets and backups, plus clusters and firewalls that delete themselves. The cap is £50 a month.",
  },
  {
    title: "Identity is the perimeter",
    body: "OIDC for every pipeline, no stored cloud secrets, Conditional Access and PIM for people, and nothing exposed without authentication at the edge.",
  },
  {
    title: "Today, planned and proven stay apart",
    body: "Each decision says whether it is running, in review or planned. Nothing counts as proven until a dated run record shows it working.",
  },
];

function count(status: string) {
  return DECISIONS.filter((d) => d.status === status).length;
}

export default function ArchitecturePage() {
  return (
    <>
      <ScrollProgress />
      <PageShell
        title="Architecture"
        intro="How the Blue Layer Systems platform is designed, and why. Most of the target is still being built over a 28-month plan, so every part is marked as running today, in review or planned."
      >
        {/* At a glance */}
        <Reveal>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-border border border-border rounded-lg overflow-hidden">
            {[
              { n: DECISIONS.length, l: "Design decisions" },
              { n: count("today"), l: "Running today" },
              { n: count("review") + count("progress"), l: "In review or progress" },
              { n: count("planned"), l: "Planned" },
            ].map((s) => (
              <div key={s.l} className="bg-surface p-5">
                <dt className="text-xs text-text-mute">{s.l}</dt>
                <dd className="mt-1 text-2xl font-semibold text-text tabular-nums">{s.n}</dd>
              </div>
            ))}
          </dl>
        </Reveal>

        {/* Principles */}
        <section aria-labelledby="principles" className="mt-20">
          <Reveal>
            <h2 id="principles" className="text-xl font-semibold text-text">Principles</h2>
          </Reveal>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {PRINCIPLES.map((p) => (
              <Reveal key={p.title} className="rounded-lg border border-border bg-surface p-6">
                <h3 className="font-medium text-text">{p.title}</h3>
                <p className="mt-2 text-sm text-text-dim leading-relaxed">{p.body}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Today vs target */}
        <section aria-labelledby="map" className="mt-20">
          <Reveal>
            <h2 id="map" className="text-xl font-semibold text-text">Today and target</h2>
            <p className="mt-2 text-text-dim max-w-prose">
              Each component as it runs now and as the design intends it. Select one to read the decision behind it.
            </p>
          </Reveal>
          <div className="mt-8 space-y-10">
            {ZONES.map((zone) => (
              <Reveal key={zone}>
                <h3 className="text-sm font-medium text-text-mute uppercase tracking-wider">{zone}</h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-text-mute border-b border-border">
                        <th scope="col" className="py-2 pr-4 font-normal w-1/2">Today</th>
                        <th scope="col" className="py-2 font-normal">Target</th>
                      </tr>
                    </thead>
                    <tbody>
                      {COMPONENTS.filter((c) => c.zone === zone).map((c) => (
                        <tr key={c.target} className="border-b border-border/60 align-top">
                          <td className="py-2.5 pr-4 text-text-dim">
                            {c.today ?? <span className="text-text-mute">Not built yet</span>}
                          </td>
                          <td className="py-2.5">
                            <a href={`#${c.decision}`} className="text-text hover:text-accent transition-colors">
                              {c.target}
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Delivery plan */}
        <section aria-labelledby="plan" className="mt-20">
          <Reveal>
            <h2 id="plan" className="text-xl font-semibold text-text">Delivery plan</h2>
            <p className="mt-2 text-text-dim max-w-prose">
              28 months of part-time work, in phases that each end with something running and a recorded proof.
            </p>
          </Reveal>
          <ol className="mt-8 relative border-l border-border ml-2 space-y-8">
            {PHASES.map((p) => (
              <li key={p.months} className="pl-6 relative">
                <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
                <Reveal>
                  <p className="font-mono text-xs text-text-mute">Months {p.months}</p>
                  <h3 className="mt-0.5 font-medium text-text">
                    {p.title}
                    {p.cert && (
                      <span className="ml-2 rounded px-1.5 py-0.5 bg-surface-2 font-mono text-[11px] text-text-dim align-middle">
                        {p.cert}
                      </span>
                    )}
                  </h3>
                  <ul className="mt-2 space-y-1">
                    {p.build.map((b) => (
                      <li key={b} className="text-sm text-text-dim leading-relaxed">{b}</li>
                    ))}
                  </ul>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        {/* Decisions */}
        <section aria-labelledby="decisions" className="mt-20">
          <Reveal>
            <h2 id="decisions" className="text-xl font-semibold text-text">Decisions</h2>
            <p className="mt-2 text-text-dim max-w-prose">
              One record per decision: the verdict, why, the alternatives that lost, the trade-offs accepted and how
              failure is handled. Open one to read it in full.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <DecisionBadge status="today" />
              <DecisionBadge status="review" />
              <DecisionBadge status="planned" />
            </div>
          </Reveal>
          <div className="mt-8">
            <DecisionList decisions={DECISIONS} />
          </div>
        </section>

        {/* Standards */}
        <section aria-labelledby="standards" className="mt-20">
          <Reveal>
            <h2 id="standards" className="text-xl font-semibold text-text">Standards mapping</h2>
            <p className="mt-2 text-text-dim max-w-prose">
              How the design lines up with the frameworks employers use. It is a mapping, not a claim of compliance,
              and departures are recorded with the trigger that would reverse them.
            </p>
          </Reveal>
          <Reveal className="mt-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-text-mute border-b border-border">
                  <th scope="col" className="py-2 pr-4 font-normal">Framework</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Area</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Status</th>
                  <th scope="col" className="py-2 font-normal min-w-[16rem]">How</th>
                </tr>
              </thead>
              <tbody>
                {STANDARDS.map((s) => (
                  <tr key={s.framework + s.area} className="border-b border-border/60 align-top">
                    <td className="py-2.5 pr-4 text-text">{s.framework}</td>
                    <td className="py-2.5 pr-4 text-text-dim">{s.area}</td>
                    <td className="py-2.5 pr-4"><StandardBadge status={s.status} /></td>
                    <td className="py-2.5 text-text-dim leading-relaxed">{s.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Reveal>
        </section>

        {/* Links */}
        <Reveal className="mt-20 flex flex-wrap gap-4">
          <a
            href="https://github.com/CalmAfterReboot/BLS-platform"
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm text-text hover:border-text-mute transition-colors"
          >
            Source on GitHub <ExternalLink size={13} aria-hidden="true" />
          </a>
          <Link
            href="/platform"
            className="inline-flex items-center gap-1.5 rounded-md border border-border px-4 py-2 text-sm text-text hover:border-text-mute transition-colors"
          >
            See the running platform <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </Reveal>
      </PageShell>
    </>
  );
}
