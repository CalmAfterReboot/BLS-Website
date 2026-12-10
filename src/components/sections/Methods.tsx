import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { listMethods, type MethodMeta } from "@/lib/methods";
import { Section, SectionHeader } from "@/components/sections/SectionHeader";

export function MethodList({ methods }: { methods: MethodMeta[] }) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {methods.map((m) => (
        <li key={m.slug}>
          <Link
            href={`/methods/${m.slug}`}
            className="group grid grid-cols-1 sm:grid-cols-[9rem_1fr_auto] gap-x-6 gap-y-2 py-6 sm:py-7"
          >
            <span className="text-sm text-text-mute pt-0.5">Method</span>
            <span>
              <span className="block text-lg font-medium text-text leading-snug group-hover:text-accent-strong transition-colors">
                {m.title}
              </span>
              <span className="mt-2 text-text-dim leading-relaxed line-clamp-3">{m.intro}</span>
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

export function Methods() {
  const methods = listMethods();
  if (methods.length === 0) return null;

  return (
    <Section id="methods">
      <SectionHeader
        id="methods"
        title="Methods"
        action={
          <Link href="/methods" className="text-sm text-accent hover:text-accent-strong underline underline-offset-4 decoration-accent/40">
            All methods
          </Link>
        }
      >
        Ways of working I use, credited to the people who created them, with the trade-offs
        stated plainly.
      </SectionHeader>
      <div className="lg:col-span-8">
        <MethodList methods={methods} />
      </div>
    </Section>
  );
}
