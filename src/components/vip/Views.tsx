import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, ExternalLink, FileText, Folder, Pencil, Plus } from "lucide-react";
import { editHref, readHref, dirOf } from "@/lib/vip/content/paths";
import { checkedLabel, titleFor, type FolderView, type FrontMatter, type Source, type Titles } from "@/lib/vip/content/tree";
import { Markdown } from "./Markdown";
import { GoExercise } from "./GoExercise";
import type { Exercise } from "@/lib/vip/content/exercise";
import type { Explanations } from "./codeKey";

export function Breadcrumbs({ path, titles = {} }: { path: string; titles?: Titles }) {
  const parts = path.replace(/\.md$/, "").split("/").filter(Boolean);
  const label = (i: number) => {
    const sub = parts.slice(0, i + 1).join("/");
    return titles[sub] ?? titles[`${sub}.md`] ?? titleFor(i === parts.length - 1 && path.endsWith(".md") ? `${sub}.md` : sub);
  };
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-text-mute">
      <Link href="/vip" className="hover:text-text">Members</Link>
      {parts.map((p, i) => {
        const isLast = i === parts.length - 1;
        const href = `/vip/read/${parts.slice(0, i + 1).join("/")}`;
        return (
          <span key={href} className="flex items-center gap-1">
            <span aria-hidden="true">/</span>
            {isLast ? <span className="text-text-dim">{label(i)}</span> : <Link href={href} className="hover:text-text">{label(i)}</Link>}
          </span>
        );
      })}
    </nav>
  );
}

export function FolderList({ view }: { view: FolderView }) {
  return (
    <div className="space-y-8">
      {view.folders.length > 0 && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {view.folders.map((f) => (
            <li key={f.path}>
              <Link href={`/vip/read/${f.path}`} className="group flex h-full items-start gap-3 rounded-lg border border-border bg-surface p-5 hover:border-text-mute/60 transition-colors">
                <Folder size={18} className="mt-0.5 shrink-0 text-accent" aria-hidden="true" />
                <span>
                  <span className="block font-medium text-text group-hover:text-accent-strong">{f.title}</span>
                  <span className="text-sm text-text-mute">{f.count} {f.count === 1 ? "page" : "pages"}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {view.files.length > 0 && (
        <ol className="divide-y divide-border rounded-lg border border-border bg-surface">
          {view.files.map((f, i) => (
            <li key={f.path} className="flex items-center gap-3 px-5 py-3">
              <span className="w-6 text-right font-mono text-xs text-text-mute tabular-nums">{i + 1}</span>
              <FileText size={15} className="shrink-0 text-text-mute" aria-hidden="true" />
              <Link href={readHref(f.path)} className="flex-1 text-text hover:text-accent-strong">{f.title}</Link>
              <Link href={editHref(f.path)} aria-label={`Edit ${f.title}`} className="rounded p-1.5 text-text-mute hover:bg-surface-2 hover:text-text">
                <Pencil size={14} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ol>
      )}
      <Link href={`/vip/new${view.path ? `?folder=${encodeURIComponent(view.path)}` : ""}`} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-sm text-text-dim hover:text-text hover:border-text-mute transition-colors">
        <Plus size={14} aria-hidden="true" /> New page here
      </Link>
    </div>
  );
}

export function PageView({
  path,
  body,
  front,
  prev,
  next,
  position,
  siblings,
  titles,
  explanations,
  exercise,
}: {
  path: string;
  body: string;
  front: FrontMatter;
  titles: Titles;
  prev: string | null;
  next: string | null;
  position: { index: number; total: number };
  siblings: string[];
  explanations?: Explanations;
  exercise?: (Exercise & { runner: string }) | null;
}) {
  const t = (p: string) => titleFor(p, titles);
  // On wide screens the explorer on the left already lists a course step's
  // lessons, so the page drops its own copy of that list there.
  const inExplorer = path.startsWith("course/steps/");
  return (
    <div className={`grid grid-cols-1 gap-10 lg:grid-cols-[15rem_1fr] ${inExplorer ? "xl:grid-cols-1" : ""}`}>
      <aside className={`order-2 lg:order-1 ${inExplorer ? "xl:hidden" : ""}`}>
        <div className="lg:sticky lg:top-24">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-text-mute">{dirOf(path) ? titleFor(dirOf(path), titles) : "Notes"}</p>
          <ol className="space-y-0.5 text-sm max-h-[70vh] overflow-y-auto pr-2">
            {siblings.map((s) => (
              <li key={s}>
                <Link
                  href={readHref(s)}
                  aria-current={s === path ? "page" : undefined}
                  className={`block rounded px-2 py-1 ${s === path ? "bg-surface-2 text-text" : "text-text-dim hover:text-text"}`}
                >
                  {t(s)}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </aside>

      <article className="order-1 lg:order-2 min-w-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumbs path={path} titles={titles} />
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-text-mute">{position.index + 1} / {position.total}</span>
            <Link href={editHref(path)} className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-base hover:bg-accent-strong transition-colors">
              <Pencil size={13} aria-hidden="true" /> Edit
            </Link>
          </div>
        </div>

        <LessonHeader front={front} />

        <Markdown source={body} path={path} explanations={explanations} />

        {exercise && <GoExercise key={path} exercise={exercise} runner={exercise.runner} />}

        <Resources sources={front.sources} />

        <nav aria-label="Walk through" className="mt-16 grid grid-cols-2 gap-3 border-t border-border pt-6">
          {prev ? (
            <Link href={readHref(prev)} className="group rounded-lg border border-border p-4 hover:border-text-mute/60">
              <span className="flex items-center gap-1 text-xs text-text-mute"><ArrowLeft size={12} aria-hidden="true" /> Previous</span>
              <span className="mt-1 block text-text group-hover:text-accent-strong">{t(prev)}</span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={readHref(next)} className="group rounded-lg border border-border p-4 text-right hover:border-text-mute/60">
              <span className="flex items-center justify-end gap-1 text-xs text-text-mute">Next <ArrowRight size={12} aria-hidden="true" /></span>
              <span className="mt-1 block text-text group-hover:text-accent-strong">{t(next)}</span>
            </Link>
          ) : <span />}
        </nav>
      </article>
    </div>
  );
}

const STATUS: Record<string, string> = {
  draft: "Draft",
  validated: "Code checked in the lab sandbox",
  "needs-version-check": "Versions need checking",
};

function LessonHeader({ front }: { front: FrontMatter }) {
  const facts: [string, string][] = [];
  if (front.step) facts.push(["Step", front.step]);
  if (front.hours) facts.push(["Time", `about ${front.hours} ${front.hours === "1" ? "hour" : "hours"}`]);
  if (front.months) facts.push(["When", front.months === "0" ? "now" : `months ${front.months}`]);
  if (front.status) facts.push(["Status", STATUS[front.status] ?? front.status]);
  for (const [k, v] of front.other) facts.push([k.charAt(0).toUpperCase() + k.slice(1).replace(/[-_]/g, " "), v]);
  if (!front.title && facts.length === 0 && front.sources.length === 0) return null;
  return (
    <div className="mb-8 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
      {front.title && <p className="font-medium text-text">{front.title}</p>}
      {facts.length > 0 && (
        <dl className="mt-1 flex flex-wrap gap-x-6 gap-y-1">
          {facts.map(([k, v]) => (
            <div key={k} className="flex gap-1.5">
              <dt className="text-text-mute">{k}</dt>
              <dd className="text-text-dim">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {front.sources.length > 0 && (
        <a href="#resources" className="mt-2 inline-flex items-center gap-1.5 text-accent hover:text-accent-strong">
          <BookOpen size={14} aria-hidden="true" /> {front.sources.length} {front.sources.length === 1 ? "resource" : "resources"} for this lesson
        </a>
      )}
      {front.checks.length > 0 && (
        <details className="mt-2">
          <summary className="cursor-pointer text-text-mute hover:text-text">How the code was checked</summary>
          <ul className="mt-1 list-disc pl-5 text-text-dim">
            {front.checks.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </details>
      )}
    </div>
  );
}

const KIND: Record<string, string> = {
  book: "Books",
  video: "Videos",
  docs: "Official documentation",
  doc: "Official documentation",
  manual: "Official documentation",
  reading: "Further reading",
  article: "Further reading",
};

function Resources({ sources }: { sources: Source[] }) {
  if (sources.length === 0) return null;
  const groups = new Map<string, Source[]>();
  for (const s of sources) {
    const g = (s.kind && KIND[s.kind.toLowerCase()]) ?? (s.kind ? s.kind.charAt(0).toUpperCase() + s.kind.slice(1) : "Sources");
    groups.set(g, [...(groups.get(g) ?? []), s]);
  }
  return (
    <section id="resources" aria-labelledby="resources-title" className="mt-12 scroll-mt-24 rounded-lg border border-border bg-surface p-5">
      <h2 id="resources-title" className="text-lg font-semibold text-text">Resources</h2>
      {[...groups.entries()].map(([g, list]) => (
        <div key={g} className="mt-4">
          {groups.size > 1 || g !== "Sources" ? <h3 className="text-xs font-medium uppercase tracking-wider text-text-mute">{g}</h3> : null}
          <ul className="mt-2 space-y-2">
            {list.map((s) => (
              <li key={s.title + (s.url ?? "")} className="text-sm">
                {s.url ? (
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-text hover:text-accent-strong">
                    {s.title} <ExternalLink size={12} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-text">{s.title}</span>
                )}
                {s.note && <span className="block text-text-dim">{s.note}</span>}
                {checkedLabel(s.checked) && <span className="block text-xs text-text-mute">{checkedLabel(s.checked)}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
