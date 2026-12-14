import Link from "next/link";
import { notFound } from "next/navigation";
import { PageShell } from "@/components/layout/PageHeader";
import { Tag, StatusPill } from "@/components/ui/Tag";
import { certifications, experience, features, identity } from "@/config/bls.config";

export const metadata = {
  title: "About",
  description: "Background, experience and certifications of Mihai Ferencz, infrastructure and platform engineer.",
};

const WAYS_OF_WORKING = [
  {
    title: "Diagnose before changing",
    body: "Ask the question that splits the problem in two before running a checklist. In the VPN incident, one question about whether other users could connect showed that only some were affected, which changed where to look.",
    href: "/case-studies/vpn-rds-cascade",
  },
  {
    title: "Scope before recommending",
    body: "Discover what is actually in the estate before proposing a migration, so the recommendation rests on evidence and not on licensing pressure.",
    href: "/case-studies/azure-discovery-methodology",
  },
  {
    title: "Leave a repeatable runbook",
    body: "Turn one-off fixes into steps someone else can follow, so the next estate is a routine job and not a new project.",
    href: "/case-studies/school-onboarding-runbook",
  },
];

const certTone = { passed: "ok", "in-progress": "warning", planned: "info" } as const;
const certLabel = { passed: "Passed", "in-progress": "In progress", planned: "Planned" } as const;

export default function AboutPage() {
  // Hidden for now: flip features.showAbout in src/config/bls.config.ts to restore.
  if (!features.showAbout) notFound();

  return (
    <PageShell
      title="About"
      intro={`${identity.full_name} Ferencz. Infrastructure and platform engineer based in ${identity.location}, working across network, identity, cloud and platform.`}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16">
        <div className="lg:col-span-7 space-y-16">
          <section aria-labelledby="how">
            <h2 id="how" className="text-xl font-semibold text-text">How I work</h2>
            <ul className="mt-6 divide-y divide-border border-y border-border">
              {WAYS_OF_WORKING.map((w) => (
                <li key={w.title} className="py-6">
                  <h3 className="font-medium text-text">{w.title}</h3>
                  <p className="mt-2 text-text-dim leading-relaxed max-w-prose">{w.body}</p>
                  <Link href={w.href} className="mt-3 inline-block text-sm text-accent hover:text-accent-strong underline underline-offset-4 decoration-accent/40">
                    Read the case study
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="exp">
            <h2 id="exp" className="text-xl font-semibold text-text">Experience</h2>
            <ol className="mt-6 space-y-8">
              {experience.map((job) => (
                <li key={job.id} className="grid grid-cols-1 sm:grid-cols-[10rem_1fr] gap-x-8 gap-y-1">
                  <p className="text-sm text-text-mute pt-0.5">{job.period}</p>
                  <div>
                    <h3 className="font-medium text-text">{job.role}, {job.company.trim()}</h3>
                    <p className="mt-2 text-text-dim leading-relaxed max-w-prose">{job.summary}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <aside className="lg:col-span-5 space-y-12">
          <section aria-labelledby="certs">
            <h2 id="certs" className="text-xl font-semibold text-text">Certifications</h2>
            <ul className="mt-6 space-y-4">
              {certifications.map((c) => (
                <li key={c.name} className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-text font-medium">{c.name}</p>
                    <p className="text-sm text-text-dim">{c.full_name}</p>
                  </div>
                  <StatusPill tone={certTone[c.status]}>{certLabel[c.status]}</StatusPill>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="daily">
            <h2 id="daily" className="text-xl font-semibold text-text">Day-to-day stack</h2>
            <div className="mt-6 flex flex-wrap gap-1.5">
              {experience[0].stack.daily.map((t) => (
                <Tag key={t}>{t}</Tag>
              ))}
            </div>
          </section>

          <section aria-labelledby="avail" className="rounded-lg border border-border bg-surface p-6">
            <h2 id="avail" className="font-medium text-text">Working together</h2>
            <p className="mt-2 text-sm text-text-dim leading-relaxed">
              Remote or hybrid, full UK right to work, based in Carlisle.
            </p>
            <Link href="/contact" className="mt-4 inline-flex px-4 py-2 rounded-md bg-accent text-base text-sm font-medium hover:bg-accent-strong transition-colors">
              Get in touch
            </Link>
          </section>
        </aside>
      </div>
    </PageShell>
  );
}
