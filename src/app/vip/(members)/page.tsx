import Link from "next/link";
import { ArrowRight, Wrench } from "lucide-react";
import { requireOwner } from "@/lib/vip/guard";
import { getStore } from "@/lib/vip/content/store";
import { folderView, sortPaths } from "@/lib/vip/content/tree";
import { readHref } from "@/lib/vip/content/paths";
import { FolderList } from "@/components/vip/Views";
import { StoreError } from "@/components/vip/StoreError";

export const dynamic = "force-dynamic";

export default async function VipHome() {
  const check = await requireOwner("/vip");
  if (check.status !== "owner") return null;
  let paths: string[];
  try {
    paths = (await (await getStore()).list()).map((f) => f.path);
  } catch (e) {
    return <StoreError error={e} />;
  }
  const view = folderView(paths, "");
  const first = (folder: string) => sortPaths(paths.filter((p) => p.startsWith(`${folder}/`)))[0];
  const path = [
    { folder: "design", title: "Read the design", body: "How the platform is built and why, one section per page, in order." },
    { folder: "course", title: "Work through the course", body: "Hands-on lessons, step by step. Each lesson ends with its resources." },
    { folder: "defence", title: "Practise explaining it", body: "Questions and answers about each decision, kept apart from the design." },
  ].filter((s) => first(s.folder));

  return (
    <div className="space-y-12">
      <header>
        <h1 className="text-h2 font-semibold tracking-tight text-text">Start here</h1>
        <p className="mt-3 max-w-prose text-lg text-text-dim">
          Three parts, in this order. Next and Previous at the bottom of each page walk you through, and Edit changes any page.
        </p>
      </header>
      <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {path.map((s, i) => (
          <li key={s.folder}>
            <Link href={readHref(first(s.folder)!)} className="group flex h-full flex-col rounded-lg border border-border bg-surface p-5 hover:border-text-mute/60 transition-colors">
              <span className="font-mono text-xs text-text-mute">{i + 1}</span>
              <span className="mt-1 font-medium text-text group-hover:text-accent-strong">{s.title}</span>
              <span className="mt-2 flex-1 text-sm text-text-dim">{s.body}</span>
              <span className="mt-4 inline-flex items-center gap-1 text-sm text-accent">Open <ArrowRight size={13} aria-hidden="true" /></span>
            </Link>
          </li>
        ))}
      </ol>
      <section aria-labelledby="all-folders">
        <h2 id="all-folders" className="mb-4 text-lg font-semibold text-text">All folders</h2>
      <FolderList view={view} />
      </section>
      <Link href="/vip/tools" className="inline-flex items-center gap-1.5 text-sm text-text-mute hover:text-text">
        <Wrench size={14} aria-hidden="true" /> Tools
      </Link>
    </div>
  );
}
