"use client";

import { Eye, EyeOff } from "lucide-react";

interface Props {
  enabled: boolean;
  onChange: (v: boolean) => void;
}

export function AnonymiseToggle({ enabled, onChange }: Props) {
  return (
    <button aria-pressed={enabled}
      onClick={() => onChange(!enabled)}
      className={`inline-flex items-center gap-2 px-3 py-2 rounded-md border text-xs transition-colors ${
        enabled
          ? "border-accent text-accent bg-surface"
          : "border-border text-text-dim hover:border-accent hover:text-accent"
      }`}
    >
      {enabled ? <EyeOff size={12} /> : <Eye size={12} />}
      {enabled ? "Anonymised" : "Anonymise names"}
    </button>
  );
}
