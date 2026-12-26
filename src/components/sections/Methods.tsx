import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { MethodMeta } from "@/lib/methods";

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
