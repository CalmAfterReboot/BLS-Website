"use client";

import { Sparkles } from "lucide-react";

export function DemoDataButton({ onLoad }: { onLoad: () => void }) {
  return (
    <button
      onClick={onLoad}
      className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-accent text-accent text-xs hover:bg-accent hover:text-base transition-colors"
    >
      <Sparkles size={12} />
      Load demo data
    </button>
  );
}
