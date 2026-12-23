import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const ITEMS = [
  { href: "/methods", title: "Methods", body: "Ways of working I use, credited to their creators, starting with the Elephant-Goldfish Model." },
  { href: "/projects", title: "Projects", body: "Infrastructure as code and platform work, built in a home lab that mirrors production." },
  { href: "/platform", title: "Platform", body: "The running platform, with live dashboards you can open behind Cloudflare Zero Trust." },
  { href: "/tools", title: "Tools", body: "Small utilities from client work, such as the in-browser Estate Audit Viewer." },
];

export function Explore() {
  return (
    <section aria-labelledby="explore-title" className="px-6 lg:px-8 py-20 lg:py-24 border-t border-border">
      <div className="max-w-6xl mx-auto">
        <h2 id="explore-title" className="text-h2 font-semibold text-text">Explore more</h2>
        <ul className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {ITEMS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="group flex h-full flex-col rounded-lg border border-border bg-surface p-6 hover:border-text-mute/60 transition-colors"
              >
                <span className="flex items-start justify-between gap-4">
                  <span className="font-medium text-text">{item.title}</span>
                  <ArrowUpRight size={16} aria-hidden="true" className="text-text-mute group-hover:text-accent transition-colors" />
                </span>
                <span className="mt-2 text-sm text-text-dim leading-relaxed">{item.body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
