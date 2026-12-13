import Link from "next/link";
import { Tag, StatusPill } from "@/components/ui/Tag";
import type { VipPostMeta } from "@/lib/vip/content/types";
import type { VipTool } from "@/lib/vip/tools/registry";

function fmt(date: string) {
  if (!date) return "";
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function PostList({ posts }: { posts: VipPostMeta[] }) {
  if (posts.length === 0) return <p className="text-text-mute">No posts yet.</p>;
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
      {posts.map((p) => (
        <li key={p.slug}>
          <Link href={`/vip/posts/${p.slug}`} className="group flex flex-col gap-1 px-5 py-4 hover:bg-surface-2 transition-colors sm:flex-row sm:items-center sm:gap-6">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-text group-hover:text-accent-strong">{p.title}</p>
              <p className="mt-0.5 text-sm text-text-dim">{p.summary}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-xs text-text-mute">
              <Tag>{p.layer}</Tag>
              <time dateTime={p.date}>{fmt(p.date)}</time>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function ToolGrid({ tools }: { tools: VipTool[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((t) => {
        const inner = (
          <>
            <div className="flex items-center justify-between gap-2">
              <Tag>{t.layer}</Tag>
              {t.status === "available" ? <StatusPill tone="ok">Available</StatusPill> : <StatusPill tone="info">Planned</StatusPill>}
            </div>
            <p className="mt-4 font-medium text-text">{t.name}</p>
            <p className="mt-1 text-sm text-text-dim">{t.summary}</p>
          </>
        );
        return (
          <li key={t.id}>
            {t.status === "available" ? (
              <Link href={`/vip/tools/${t.id}`} className="block h-full rounded-lg border border-border bg-surface p-5 hover:border-accent/50 hover:bg-surface-2 transition-colors">{inner}</Link>
            ) : (
              <div className="h-full rounded-lg border border-dashed border-border p-5 opacity-80">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export { fmt as formatDate };
