"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Volume2 } from "lucide-react";
import * as speech from "@/components/vip/readAloud";
import { ReadAloudBar } from "@/components/vip/ReadAloud";

// Read aloud for public pages, using audio recorded ahead of time.
export function ListenToPage() {
  const path = usePathname();
  const { status } = useSyncExternalStore(speech.subscribe, speech.getState, speech.getServerState);
  useEffect(() => () => speech.stop(), [path]);

  const start = () => {
    const main = document.getElementById("main");
    if (!main) return;
    const name = document.title.split(" | ")[0];
    speech.play(name === "BLS" ? "This page" : name, speech.publicBlocks(main), 0, true);
  };

  return (
    <>
      {/* The player takes its place while reading. */}
      {status === "idle" && (
        <button
          type="button"
          onClick={start}
          data-read-skip
          className="fixed bottom-4 left-4 z-30 inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-dim shadow-lg transition-colors hover:border-text-mute hover:text-text"
        >
          <Volume2 size={15} aria-hidden="true" /> Listen to this page
        </button>
      )}
      <ReadAloudBar voices={speech.RECORDED} />
    </>
  );
}
