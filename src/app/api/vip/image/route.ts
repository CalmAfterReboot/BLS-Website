import { NextResponse, type NextRequest } from "next/server";
import { ownerApiStatus } from "@/lib/vip/guard";
import { getStore, NotSignedInError } from "@/lib/vip/content/store";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, isImagePath } from "@/lib/vip/content/paths";

// Pictures used by private pages. Like the pages, they stay in the content repo
// and are read at request time, for the owner only.

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "private, no-store" };
const fail = (status: number, error: string) => NextResponse.json({ error }, { status, headers: NO_STORE });

export async function GET(req: NextRequest) {
  const check = await ownerApiStatus();
  if (check.status) return fail(check.status, check.status === 401 ? "Your sign-in expired. Sign in again." : "not allowed");
  const path = req.nextUrl.searchParams.get("path");
  if (!isImagePath(path)) return fail(404, "not found");
  try {
    const bytes = await (await getStore()).readBytes(path);
    if (!bytes || bytes.length > MAX_IMAGE_BYTES) return fail(404, "not found");
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        ...NO_STORE,
        "Content-Type": IMAGE_TYPES[path.slice(path.lastIndexOf(".") + 1).toLowerCase()],
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    if (e instanceof NotSignedInError) return fail(401, "Your sign-in expired. Sign in again.");
    console.error("image: read failed", e instanceof Error ? e.message : "unknown");
    return fail(502, "The picture could not be loaded. Try again.");
  }
}
