"use client";

import dynamic from "next/dynamic";

// Browser-only overlay. Next 15 forbids `ssr: false` dynamic imports in Server
// Components, so it lives behind this Client Component boundary.
const ChatWidget = dynamic(
  () => import("@/components/ui/ChatWidget").then((m) => ({ default: m.ChatWidget })),
  { ssr: false }
);

export function ClientOverlays() {
  return <ChatWidget />;
}
