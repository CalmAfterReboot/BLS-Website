import { StatusPill } from "@/components/ui/Tag";
import type { DecisionStatus, StandardStatus } from "@/data/architecture";

const DECISION: Record<DecisionStatus, { tone: "ok" | "warning" | "info"; label: string }> = {
  today: { tone: "ok", label: "Running today" },
  review: { tone: "warning", label: "Fix in review" },
  progress: { tone: "warning", label: "In progress" },
  planned: { tone: "info", label: "Planned" },
};

const STANDARD: Record<StandardStatus, { tone: "ok" | "warning" | "info"; label: string }> = {
  proven: { tone: "ok", label: "Met and proven" },
  designed: { tone: "ok", label: "Designed to meet" },
  departure: { tone: "warning", label: "Deliberate departure" },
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
