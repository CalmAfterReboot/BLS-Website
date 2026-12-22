import Link from "next/link";
import { ArrowLeft, ArrowRight, FileText, Folder, Pencil, Plus } from "lucide-react";
import { editHref, readHref, titleFromName, baseOf, dirOf } from "@/lib/vip/content/paths";
import type { FolderView } from "@/lib/vip/content/tree";
import { Markdown } from "./Markdown";

export function Breadcrumbs({ path }: { path: string }) {
  const parts = path.replace(/\.md$/, "").split("/").filter(Boolean);
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-text-mute">
      <Link href="/vip" className="hover:text-text">Members</Link>
      {parts.map((p, i) => {
        const isLast = i === parts.length - 1;
        const href = `/vip/read/${parts.slice(0, i + 1).join("/")}`;
        return (
          <span key={href} className="flex items-center gap-1">
            <span aria-hidden="true">/</span>
            {isLast ? <span className="text-text-dim">{titleFromName(p)}</span> : <Link href={href} className="hover:text-text">{titleFromName(p)}</Link>}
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
}: {
  path: string;
  body: string;
  front: Record<string, string>;
  prev: string | null;
  next: string | null;
  position: { index: number; total: number };
  siblings: string[];
}) {
  const meta = Object.entries(front).filter(([k]) => !["title", "id"].includes(k));
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[15rem_1fr]">
      <aside className="order-2 lg:order-1">
        <div className="lg:sticky lg:top-24">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-text-mute">{titleFromName(baseOf(dirOf(path)) || "Notes")}</p>
          <ol className="space-y-0.5 text-sm max-h-[70vh] overflow-y-auto pr-2">
            {siblings.map((s) => (
              <li key={s}>
                <Link
                  href={readHref(s)}
                  aria-current={s === path ? "page" : undefined}
                  className={`block rounded px-2 py-1 ${s === path ? "bg-surface-2 text-text" : "text-text-dim hover:text-text"}`}
                >
                  {titleFromName(baseOf(s))}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </aside>

      <article className="order-1 lg:order-2 min-w-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumbs path={path} />
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-text-mute">{position.index + 1} / {position.total}</span>
            <Link href={editHref(path)} className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-base hover:bg-accent-strong transition-colors">
              <Pencil size={13} aria-hidden="true" /> Edit
            </Link>
          </div>
        </div>

        {meta.length > 0 && (
          <dl className="mb-8 flex flex-wrap gap-x-6 gap-y-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm">
            {front.title && <div className="w-full font-medium text-text">{front.title}</div>}
            {meta.map(([k, v]) => (
              <div key={k} className="flex gap-1.5">
                <dt className="text-text-mute">{k}</dt>
                <dd className="text-text-dim">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        <Markdown source={body} path={path} />

        <nav aria-label="Walk through" className="mt-16 grid grid-cols-2 gap-3 border-t border-border pt-6">
          {prev ? (
            <Link href={readHref(prev)} className="group rounded-lg border border-border p-4 hover:border-text-mute/60">
              <span className="flex items-center gap-1 text-xs text-text-mute"><ArrowLeft size={12} aria-hidden="true" /> Previous</span>
              <span className="mt-1 block text-text group-hover:text-accent-strong">{titleFromName(baseOf(prev))}</span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={readHref(next)} className="group rounded-lg border border-border p-4 text-right hover:border-text-mute/60">
              <span className="flex items-center justify-end gap-1 text-xs text-text-mute">Next <ArrowRight size={12} aria-hidden="true" /></span>
              <span className="mt-1 block text-text group-hover:text-accent-strong">{titleFromName(baseOf(next))}</span>
            </Link>
          ) : <span />}
        </nav>
      </article>
    </div>
  );
}
