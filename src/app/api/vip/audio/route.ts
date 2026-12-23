import { NextResponse, type NextRequest } from "next/server";
import { ownerApiStatus } from "@/lib/vip/guard";
import { NotSignedInError, readClip } from "@/lib/vip/content/store";
import { CLIP_KEY } from "@/lib/vip/content/clips";

// Lesson audio made ahead of time. It is kept in the content repo and served to
// the owner only. A missing clip is normal: the browser then makes the sentence.

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const fail = (status: number) => new NextResponse(null, { status, headers: NO_STORE });

export async function GET(req: NextRequest) {
  const check = await ownerApiStatus();
  if (check.status) return fail(check.status);
  const key = req.nextUrl.searchParams.get("key") ?? "";
  if (!CLIP_KEY.test(key)) return fail(404);
  try {
    const bytes = await readClip(key);
    if (!bytes) return fail(404);
    return new NextResponse(Buffer.from(bytes), {
      // The name changes when the words change, so the browser may keep it.
      headers: { "Cache-Control": "private, max-age=31536000, immutable", "Content-Type": "audio/mpeg", "X-Content-Type-Options": "nosniff" },
    });
  } catch (e) {
    if (e instanceof NotSignedInError) return fail(401);
    console.error("audio: read failed", e instanceof Error ? e.message : "unknown");
    return fail(502);
  }
}
