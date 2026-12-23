"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { BookOpen, ChevronRight, Compass, FileText, GraduationCap, MessagesSquare, Plus, Wrench } from "lucide-react";

// Left-hand explorer on wide screens, like an editor's file tree: every part
// of the members area, with each course step expandable to its lessons. The
// step holding the current page starts expanded. The current page is marked
// with aria-current, not colour alone.

export interface NavLesson {
  href: string;
  title: string;
}
export interface NavStep {
  href: string;
  title: string;
  lessons: NavLesson[];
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
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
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
        <ol className="ml-3 space-y-0.5 border-l border-border pl-1.5">
          {steps.map((s) => {
            const inside = path === s.href || path.startsWith(`${s.href}/`) || s.lessons.some((l) => l.href === path);
            const isOpen = toggled[s.href] ?? inside;
            const id = `step-${s.href.split("/").pop()}`;
            return (
              <li key={s.href}>
                <div className="flex items-start">
                  {s.lessons.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setToggled((t) => ({ ...t, [s.href]: !isOpen }))}
                      aria-expanded={isOpen}
                      aria-controls={id}
                      aria-label={`${isOpen ? "Collapse" : "Expand"} ${s.title}`}
                      className="mt-1 shrink-0 rounded p-0.5 text-text-mute hover:bg-surface-2 hover:text-text"
                    >
                      <ChevronRight size={13} aria-hidden="true" className={`transition-transform ${isOpen ? "rotate-90" : ""}`} />
                    </button>
                  ) : (
                    <span className="w-[18px] shrink-0" />
                  )}
                  <Link
                    href={s.href}
                    title={s.title}
                    aria-current={path === s.href ? "page" : undefined}
                    className={`min-w-0 flex-1 rounded px-1.5 py-1 text-[13px] leading-snug transition-colors ${path === s.href ? "bg-surface-2 text-text" : inside ? "text-text" : "text-text-mute hover:text-text"}`}
                  >
                    <span className="line-clamp-2">{stepShort(s.title)}</span>
                  </Link>
                </div>
                {isOpen && s.lessons.length > 0 && (
                  <ol id={id} className="mb-1 ml-[9px] space-y-px border-l border-border/70 pl-2">
                    {s.lessons.map((l) => {
                      const on = path === l.href;
                      return (
                        <li key={l.href}>
                          <Link
                            href={l.href}
                            title={l.title}
                            aria-current={on ? "page" : undefined}
                            className={`block truncate rounded px-1.5 py-0.5 text-[12.5px] leading-snug transition-colors ${on ? "bg-surface-2 font-medium text-text" : "text-text-mute hover:text-text"}`}
                          >
                            {l.title}
                          </Link>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </li>
            );
          })}
        </ol>
      )}
      <div className="pt-2">{BOTTOM.map((t) => item(t.href, t.label, t.Icon))}</div>
    </nav>
  );
}
