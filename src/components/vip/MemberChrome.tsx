import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";
import { signOutAction } from "./actions";

const LINKS = [
  { href: "/vip", label: "Start" },
  { href: "/vip/read/design/README", label: "Design" },
  { href: "/vip/read/course", label: "Course" },
  { href: "/vip/read/defence", label: "Interview practice" },
  { href: "/vip/read/reference", label: "Command reference" },
  { href: "/vip/new", label: "New page" },
];

export function MemberBar({ name, mode }: { name: string; mode: string }) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between xl:hidden">
      <nav aria-label="Members area" className="flex flex-wrap items-center gap-1 text-sm">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="rounded-md px-3 py-1.5 text-text-dim hover:bg-surface-2 hover:text-text transition-colors">
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-3 text-sm">
        <span className="inline-flex items-center gap-1.5 text-text-dim">
          <ShieldCheck size={14} className="text-status-ok" aria-hidden="true" />
          {name}
          {mode === "demo" && <span className="font-mono text-[11px] text-status-warning">demo</span>}
        </span>
        <form action={signOutAction}>
          <button type="submit" className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-text-mute hover:text-text hover:border-accent/50 transition-colors">
            <LogOut size={13} aria-hidden="true" /> Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

export function AccessDenied({ name }: { name: string }) {
  return (
    <div className="mt-10 max-w-xl rounded-lg border border-status-blocker/40 bg-status-blocker/5 p-6">
      <h2 className="text-xl font-medium text-text">No access yet</h2>
      <p className="mt-2 text-text-dim">
        You are signed in as <span className="text-text">{name}</span>, but this area is private to its owner.
      </p>
      <div className="mt-5 flex gap-3 text-sm">
        <Link href="/contact" className="rounded-md bg-accent px-3 py-1.5 font-medium text-base hover:bg-accent-strong transition-colors">Contact</Link>
        <form action={signOutAction}>
          <button type="submit" className="rounded-md border border-border px-3 py-1.5 text-text-dim hover:text-text transition-colors">Use another account</button>
        </form>
      </div>
    </div>
  );
}

export function DemoBanner() {
  return (
    <p className="mb-6 rounded-md border border-status-warning/30 bg-status-warning/5 px-3 py-2 text-sm text-text-dim">
      <span className="font-medium text-status-warning">Prototype.</span> Demo sign-in and sample content only. Edits here are kept in memory and lost on restart. The real area reads and writes your private repo.
    </p>
  );
}

/** Who is signed in, for the side navigation on wide screens. */
export function AccountBox({ name, mode }: { name: string; mode: string }) {
  return (
    <div className="mt-6 border-t border-border pt-4 text-sm">
      <p className="flex items-center gap-1.5 px-2.5 text-text-dim">
        <ShieldCheck size={14} className="text-status-ok" aria-hidden="true" />
        <span className="truncate">{name}</span>
        {mode === "demo" && <span className="font-mono text-[11px] text-status-warning">demo</span>}
      </p>
      <form action={signOutAction} className="mt-2 px-2.5">
        <button type="submit" className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-text-mute hover:text-text hover:border-accent/50 transition-colors">
          <LogOut size={13} aria-hidden="true" /> Sign out
        </button>
      </form>
    </div>
  );
}
