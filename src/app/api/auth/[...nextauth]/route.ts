import { notFound } from "next/navigation";
import type { NextRequest } from "next/server";
import { handlers } from "@/auth";
import { getVipConfig } from "@/lib/vip/config";

export const dynamic = "force-dynamic";

// The auth endpoints exist only while the members area is switched on.
function guard() {
  if (!getVipConfig().enabled) notFound();
}

export async function GET(req: NextRequest) {
  guard();
  return handlers.GET(req);
}

export async function POST(req: NextRequest) {
  guard();
  return handlers.POST(req);
}
