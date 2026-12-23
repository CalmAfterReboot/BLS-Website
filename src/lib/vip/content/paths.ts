// Path rules for members content. Pure functions, shared by server and tests.
//
// A content path is relative to the content repo root and always ends in .md,
// e.g. "design/07-proof.md". In URLs the .md is dropped: /vip/read/design/07-proof.

const SEGMENT = /^[A-Za-z0-9_][A-Za-z0-9._-]{0,99}$/;
export const MAX_PATH = 200;
export const MAX_BYTES = 512 * 1024;

/** True for a safe, editable Markdown path. No "..", no dot-folders, no absolute paths. */
export function isContentPath(p: unknown): p is string {
  if (typeof p !== "string" || p.length === 0 || p.length > MAX_PATH) return false;
  if (!p.endsWith(".md")) return false;
  const parts = p.split("/");
  return parts.every((s) => SEGMENT.test(s) && !s.includes(".."));
}

/** True for a safe folder path ("" is the root). */
export function isFolderPath(p: unknown): p is string {
  if (p === "") return true;
  if (typeof p !== "string" || p.length > MAX_PATH) return false;
  return p.split("/").every((s) => SEGMENT.test(s) && !s.includes(".."));
}

/** URL segments (already decoded by Next) to a content path, or null. */
export function segmentsToPath(segments: string[] | undefined): string | null {
  if (!segments || segments.length === 0) return null;
  const p = `${segments.join("/")}.md`;
  return isContentPath(p) ? p : null;
}

export function readHref(path: string): string {
  return `/vip/read/${path.replace(/\.md$/, "")}`;
}

export function editHref(path: string): string {
  return `/vip/edit/${path.replace(/\.md$/, "")}`;
}

export function dirOf(path: string): string {
  const i = path.lastIndexOf("/");
  return i < 0 ? "" : path.slice(0, i);
}

export function baseOf(path: string): string {
  return path.slice(path.lastIndexOf("/") + 1);
}

/** Turn a file or folder name into a title: "07-proof.md" -> "Proof". */
export function titleFromName(name: string): string {
  const s = name.replace(/\.md$/, "").replace(/^\d+[-_ ]+/, "").replace(/[-_]+/g, " ").trim();
  if (/^readme$/i.test(s)) return "Start here";
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : name;
}

/** Make a filename from a title the user typed: "Notes on PIM" -> "notes-on-pim.md". */
export function fileNameFromTitle(title: string): string {
  const s = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return s ? `${s}.md` : "";
}

/**
 * Resolve a link found inside a Markdown file to a site URL.
 * Relative .md links go to the reader; everything else is returned unchanged.
 */
export function resolveLink(fromPath: string, href: string): string {
  if (!href || /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith("#") || href.startsWith("/")) return href;
  const [target, hash] = href.split("#");
  if (!target.endsWith(".md")) return href;
  const parts = dirOf(fromPath) ? dirOf(fromPath).split("/") : [];
  for (const seg of target.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg !== "." && seg !== "") parts.push(seg);
  }
  const p = parts.join("/");
  if (!isContentPath(p)) return href;
  return readHref(p) + (hash ? `#${hash}` : "");
}

// Pictures used by pages. Only files under an "images" folder are ever served.
export const IMAGE_TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml" };
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

export function isImagePath(p: unknown): p is string {
  if (typeof p !== "string" || p.length === 0 || p.length > MAX_PATH) return false;
  const parts = p.split("/");
  if (!parts.slice(0, -1).includes("images")) return false;
  if (!Object.hasOwn(IMAGE_TYPES, p.slice(p.lastIndexOf(".") + 1).toLowerCase())) return false;
  return parts.every((s) => SEGMENT.test(s) && !s.includes(".."));
}

/** A picture link inside a page to the address that serves it to the owner. Others are unchanged. */
export function resolveImage(fromPath: string, src: string): string {
  if (!src || /^[a-z][a-z0-9+.-]*:/i.test(src) || src.startsWith("/") || src.startsWith("#")) return src;
  const parts = dirOf(fromPath) ? dirOf(fromPath).split("/") : [];
  for (const seg of src.split("/")) {
    if (seg === "..") parts.pop();
    else if (seg !== "." && seg !== "") parts.push(seg);
  }
  const p = parts.join("/");
  return isImagePath(p) ? `/api/vip/image?path=${encodeURIComponent(p)}` : src;
}
