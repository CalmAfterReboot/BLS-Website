import { StatusPill } from "@/components/ui/Tag";
import type { DecisionStatus, StandardStatus } from "@/data/architecture";

const DECISION: Record<DecisionStatus, { tone: "ok" | "warning" | "info"; label: string }> = {
  running: { tone: "ok", label: "Running" },
  review: { tone: "warning", label: "In review" },
  planned: { tone: "info", label: "Planned" },
};

const STANDARD: Record<StandardStatus, { tone: "ok" | "warning" | "info"; label: string }> = {
  designed: { tone: "ok", label: "Designed in" },
  departure: { tone: "warning", label: "Partly, by choice" },
  planned: { tone: "info", label: "Planned" },
};

export function DecisionBadge({ status }: { status: DecisionStatus }) {
  const s = DECISION[status];
  return <StatusPill tone={s.tone}>{s.label}</StatusPill>;
}

export function StandardBadge({ status }: { status: StandardStatus }) {
  const s = STANDARD[status];
  return <StatusPill tone={s.tone}>{s.label}</StatusPill>;
}
