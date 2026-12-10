import Link from "next/link";
import { listCaseStudies } from "@/lib/case-studies";
import { Section, SectionHeader } from "@/components/sections/SectionHeader";
import { CaseStudyList } from "@/components/sections/CaseStudyList";

export function CaseStudies() {
  const studies = listCaseStudies().slice(0, 3);

  return (
    <Section id="case-studies">
      <SectionHeader
        id="case-studies"
        title="Case studies"
        action={
          <Link href="/case-studies" className="text-sm text-accent hover:text-accent-strong underline underline-offset-4 decoration-accent/40">
            See all case studies
          </Link>
        }
      >
        Write-ups of real client work: the incident or brief, how it was diagnosed, and what
        was changed so it stays fixed.
      </SectionHeader>
      <div className="lg:col-span-8">
        <CaseStudyList studies={studies} />
      </div>
    </Section>
  );
}
