import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CaseStudyList } from "@/components/sections/CaseStudyList";
import { listCaseStudies } from "@/lib/case-studies";

export const metadata = {
  title: "Case studies",
  description: "Field reports from production infrastructure work.",
};

export default function CaseStudiesIndexPage() {
  const studies = listCaseStudies();

  return (
    <div className="min-h-screen pt-28 pb-24 px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-text-mute hover:text-text transition-colors mb-8"
        >
          <ArrowLeft size={12} /> Home
        </Link>

        <h1 className="font-semibold text-4xl tracking-tight text-text mb-4">Case studies</h1>
        <p className="text-text-dim max-w-2xl mb-12">
          Long-form, anonymised write-ups of production work: incidents, methodology and discovery exercises, with the fix and what was changed to keep it fixed. Each one presents the pattern; organisations, people and places are left out.
        </p>

        <CaseStudyList studies={studies} clamp={3} />
      </div>
    </div>
  );
}
