import { requireOwner } from "@/lib/vip/guard";
import { VIP_TOOLS } from "@/lib/vip/tools/registry";
import Link from "next/link";
import { StatusPill } from "@/components/ui/Tag";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tools" };

export default async function VipTools() {
  const check = await requireOwner("/vip/tools");
  if (check.status !== "owner") return null;
  return (
    <div>
      <h1 className="text-h2 font-semibold tracking-tight text-text">Tools</h1>
      <p className="mt-3 mb-8 max-w-prose text-text-dim">
        Small platform engineering utilities. Each one is a self-contained module; where possible they run entirely in your browser and send nothing to a server.
      </p>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {VIP_TOOLS.map((t) => (
          <li key={t.id} className="rounded-lg border border-border bg-surface p-5">
            <div className="flex items-center justify-between gap-3">
              {t.status === "available" ? (
                <Link href={`/vip/tools/${t.id}`} className="font-medium text-text hover:text-accent-strong">{t.name}</Link>
              ) : (
                <span className="font-medium text-text">{t.name}</span>
              )}
              <StatusPill tone={t.status === "available" ? "ok" : "info"}>{t.status === "available" ? "Available" : "Planned"}</StatusPill>
            </div>
            <p className="mt-2 text-sm text-text-dim">{t.summary}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
