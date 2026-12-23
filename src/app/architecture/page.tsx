import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { PageShell } from "@/components/layout/PageHeader";
import { DecisionList } from "@/components/architecture/DecisionList";
import { Reveal, ScrollProgress } from "@/components/architecture/Reveal";
import { DecisionBadge, StandardBadge } from "@/components/architecture/StatusBadge";
import { DECISIONS as WRITTEN, STANDARDS, type Decision } from "@/data/architecture";
import { latestProofs, withProofs } from "@/lib/run-records";
import { PHASES } from "@/data/architecture-phases";

export const metadata = {
  title: "Architecture",
  description:
    "How the Blue Layer Systems platform is built: each part, why it is there, the skills it uses, and whether it is running, in review or planned.",
};

const PRINCIPLES = [
  {
    title: "Everything in code",
    body: "Machines, cluster, cloud and edge are defined in Git and applied by pipelines. The few manual steps are written down.",
  },
  {
    title: "Expensive things are temporary",
    body: "Everyday compute runs at home. Azure keeps only state, secrets and backups, plus clusters and firewalls that delete themselves. The limit is £50 a month.",
  },
  {
    title: "Identity is the perimeter",
    body: "Pipelines sign in without stored secrets, admin rights are time-limited, and nothing is reachable without signing in first.",
  },
  {
    title: "Running, in review and planned stay apart",
    body: "Every part says which it is. A part shows as proven, with a link to the record, only once a dated run shows it working.",
  },
];

// Re-read the platform's run records at most once an hour.
export const revalidate = 3600;

function count(decisions: Decision[], status: string) {
  return decisions.filter((d) => d.status === status).length;
}

export default async function ArchitecturePage() {
  const DECISIONS = withProofs(WRITTEN, await latestProofs(WRITTEN.map((d) => d.id)));
  return (
    <>
      <ScrollProgress />
      <PageShell
        title="Architecture"
        intro="How the Blue Layer Systems platform is built. For each part: what it is, why it is there, and the skills it uses. Each one is marked running, in review or planned."
      >
        {/* At a glance */}
        <Reveal>
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-border border border-border rounded-lg overflow-hidden">
            {[
              { n: DECISIONS.length, l: "Parts" },
              { n: count(DECISIONS, "running"), l: "Running" },
              { n: count(DECISIONS, "review"), l: "In review" },
              { n: count(DECISIONS, "planned"), l: "Planned" },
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

        {/* Decisions */}
        <section aria-labelledby="decisions" className="mt-20">
          <Reveal>
            <h2 id="decisions" className="text-xl font-semibold text-text">How it is built</h2>
            <p className="mt-2 text-text-dim max-w-prose">
              Open a part to see why it is there, the skills it uses, where it is now and what comes next.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <DecisionBadge status="running" />
              <DecisionBadge status="review" />
              <DecisionBadge status="planned" />
            </div>
          </Reveal>
          <div className="mt-8">
            <DecisionList decisions={DECISIONS} />
          </div>
        </section>

        {/* Delivery plan */}
        <section aria-labelledby="plan" className="mt-20">
          <Reveal>
            <h2 id="plan" className="text-xl font-semibold text-text">Build order</h2>
            <p className="mt-2 text-text-dim max-w-prose">
              Ten steps. Each one ends with something running and a dated record of it working.
            </p>
          </Reveal>
          <ol className="mt-8 relative border-l border-border ml-2 space-y-8">
            {PHASES.map((p) => (
              <li key={p.step} className="pl-6 relative">
                <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
                <Reveal>
                  <p className="font-mono text-xs text-text-mute">Step {p.step}</p>
                  <h3 className="mt-0.5 font-medium text-text">
                    {p.title}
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

        {/* Standards */}
        <section aria-labelledby="standards" className="mt-20">
          <Reveal>
            <h2 id="standards" className="text-xl font-semibold text-text">Standards followed</h2>
            <p className="mt-2 text-text-dim max-w-prose">
              Published frameworks the design follows. This is not a claim of compliance. Where the design departs
              from one, the reason is written down.
            </p>
          </Reveal>
          <Reveal className="mt-6 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-text-mute border-b border-border">
                  <th scope="col" className="py-2 pr-4 font-normal">Framework</th>
                  <th scope="col" className="py-2 pr-4 font-normal">Status</th>
                  <th scope="col" className="py-2 font-normal min-w-[16rem]">How</th>
                </tr>
              </thead>
              <tbody>
                {STANDARDS.map((s) => (
                  <tr key={s.name} className="border-b border-border/60 align-top">
                    <td className="py-2.5 pr-4 text-text">{s.name}</td>
                    <td className="py-2.5 pr-4"><StandardBadge status={s.status} /></td>
                    <td className="py-2.5 text-text-dim leading-relaxed">{s.how}</td>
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
