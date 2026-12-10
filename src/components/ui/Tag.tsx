import { cn } from "@/lib/cn";

export function Tag({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded px-1.5 py-0.5 bg-surface-2 font-mono text-[11px] text-text-dim", className)}>
      {children}
    </span>
  );
}

type Tone = "ok" | "warning" | "info";
const TONE: Record<Tone, string> = {
  ok: "text-status-ok bg-status-ok/10",
  warning: "text-status-warning bg-status-warning/10",
  info: "text-status-info bg-status-info/10",
};

export function StatusPill({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap", TONE[tone])}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}
