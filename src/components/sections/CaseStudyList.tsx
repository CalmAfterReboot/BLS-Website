import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CaseStudyMeta } from "@/lib/case-studies";
import { CASE_STUDY_LAYER } from "@/data/case-study-layers";

export function CaseStudyList({ studies, clamp = 2 }: { studies: CaseStudyMeta[]; clamp?: 2 | 3 }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {studies.map((study) => (
        <li key={study.slug}>
          <Link
            href={`/case-studies/${study.slug}`}
            className="group grid grid-cols-1 sm:grid-cols-[9rem_1fr_auto] gap-x-6 gap-y-2 py-6 sm:py-7"
          >
            <span className="text-sm text-text-mute pt-0.5">
              {CASE_STUDY_LAYER[study.slug] ?? "Case study"}
            </span>
            <span>
              <span className="block text-lg font-medium text-text leading-snug group-hover:text-accent-strong transition-colors">
                {study.title}
              </span>
              <span className={`mt-2 text-text-dim leading-relaxed ${clamp === 2 ? "line-clamp-2" : "line-clamp-3"}`}>
                {study.intro}
              </span>
            </span>
            <ArrowUpRight
              size={18}
              aria-hidden="true"
              className="hidden sm:block text-text-mute group-hover:text-accent transition-colors mt-1"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
