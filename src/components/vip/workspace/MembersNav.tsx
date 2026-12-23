"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Compass, FileText, GraduationCap, MessagesSquare, Plus, Wrench } from "lucide-react";

// Left-hand navigation on wide screens: every part of the members area, with
// the course steps listed so any step is one click away. The current page is
// marked with aria-current, not colour alone.

export interface NavStep {
  href: string;
  title: string;
}

const TOP = [
  { href: "/vip", label: "Start", Icon: Compass, exact: true },
  { href: "/vip/read/design", label: "Design", Icon: FileText },
  { href: "/vip/read/course", label: "Course", Icon: GraduationCap },
];
const BOTTOM = [
  { href: "/vip/read/defence", label: "Interview practice", Icon: MessagesSquare },
  { href: "/vip/read/reference", label: "Command reference", Icon: BookOpen },
  { href: "/vip/tools", label: "Tools", Icon: Wrench },
  { href: "/vip/new", label: "New page", Icon: Plus },
];

export function MembersNav({ steps }: { steps: NavStep[] }) {
  const path = usePathname() ?? "";
  const here = (href: string, exact = false) => (exact ? path === href : path === href || path.startsWith(`${href}/`) || (href === "/vip/read/design" && path.startsWith("/vip/edit/design")));
  const item = (href: string, label: string, Icon: typeof Compass, exact = false) => {
    const on = here(href, exact);
    return (
      <Link
        key={href}
        href={href}
        aria-current={on ? "page" : undefined}
        className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-sm transition-colors ${on ? "bg-surface-2 font-medium text-text" : "text-text-dim hover:bg-surface hover:text-text"}`}
      >
        <Icon size={15} aria-hidden="true" className={on ? "text-accent" : "text-text-mute"} />
        {label}
      </Link>
    );
  };
  const stepShort = (t: string) => t.replace(/^Step\s+(\d+[a-z]?):\s*/i, "$1. ");

  return (
    <nav aria-label="Members area" className="space-y-1 text-sm">
      {TOP.map((t) => item(t.href, t.label, t.Icon, t.exact))}
      {steps.length > 0 && (
        <ol className="ml-4 space-y-0.5 border-l border-border pl-2">
          {steps.map((s) => {
            const on = path === s.href || path.startsWith(`${s.href}/`);
            return (
              <li key={s.href}>
                <Link
                  href={s.href}
                  aria-current={on ? "page" : undefined}
                  className={`block rounded px-2 py-1 text-[13px] leading-snug transition-colors ${on ? "bg-surface-2 text-text" : "text-text-mute hover:text-text"}`}
                >
                  {stepShort(s.title)}
                </Link>
              </li>
            );
          })}
        </ol>
      )}
      <div className="pt-2">{BOTTOM.map((t) => item(t.href, t.label, t.Icon))}</div>
    </nav>
  );
}
