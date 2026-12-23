import { NextResponse } from "next/server";
import { ownerApiStatus } from "@/lib/vip/guard";
import { getStore, NotSignedInError } from "@/lib/vip/content/store";
import { splitFrontMatter } from "@/lib/vip/content/tree";

// Command reference sheets for the side panel. They are private content
// (reference/*.md in the content repo), so they load only for the owner, at
// request time, and are never part of the build or the public JavaScript.

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const FOLDER = "reference/";
const MAX_SHEETS = 60;

function titleOf(body: string, path: string): string {
  const h = body.match(/^#\s+(.+)$/m);
  return h ? h[1].trim() : path.slice(FOLDER.length).replace(/\.md$/, "");
}

export async function GET() {
  const check = await ownerApiStatus();
  if (check.status) return NextResponse.json({ error: check.status === 401 ? "Your sign-in expired. Sign in again." : "not allowed" }, { status: check.status, headers: NO_STORE });
  try {
    const store = await getStore();
    const paths = (await store.list())
      .map((f) => f.path)
      .filter((p) => p.startsWith(FOLDER) && !p.slice(FOLDER.length).includes("/") && !/readme\.md$/i.test(p))
      .sort()
      .slice(0, MAX_SHEETS);
    const sheets = [];
    for (const path of paths) {
      const doc = await store.read(path);
      if (!doc) continue;
      const { body } = splitFrontMatter(doc.content);
      sheets.push({ path, title: titleOf(body, path), body });
    }
    return NextResponse.json({ sheets }, { headers: NO_STORE });
  } catch (e) {
    if (e instanceof NotSignedInError) return NextResponse.json({ error: "Your sign-in expired. Sign in again." }, { status: 401, headers: NO_STORE });
    console.error("reference: read failed", e instanceof Error ? e.message : "unknown");
    return NextResponse.json({ error: "The reference could not be loaded. Try again." }, { status: 502, headers: NO_STORE });
  }
}
