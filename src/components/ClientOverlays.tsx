"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { ListenToPage } from "@/components/site/ListenToPage";

// Browser-only overlay. Next 15 forbids `ssr: false` dynamic imports in Server
// Components, so it lives behind this Client Component boundary.
const ChatWidget = dynamic(
  () => import("@/components/ui/ChatWidget").then((m) => ({ default: m.ChatWidget })),
  { ssr: false }
);

export function ClientOverlays() {
  // The members area has its own private assistant; the public chat stays off there.
  const path = usePathname();
  if (path?.startsWith("/vip")) return null;
  return (
    <>
      <ListenToPage />
      <ChatWidget />
    </>
  );
}
