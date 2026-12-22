import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/vip/guard";
import { getStore } from "@/lib/vip/content/store";
import { isFolderPath, segmentsToPath, titleFromName } from "@/lib/vip/content/paths";
import { folderView, neighbours, splitFrontMatter } from "@/lib/vip/content/tree";
import { Breadcrumbs, FolderList, PageView } from "@/components/vip/Views";
import { StoreError } from "@/components/vip/StoreError";

export const dynamic = "force-dynamic";

export default async function ReadPage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path: segs } = await params;
  const joined = segs.join("/");
  const check = await requireOwner(`/vip/read/${joined}`);
  if (check.status !== "owner") return null;

  let all: string[];
  try {
    const store = await getStore();
    all = (await store.list()).map((f) => f.path);
    const file = segmentsToPath(segs);
    if (file && all.includes(file)) {
      const doc = await store.read(file);
      if (!doc) notFound();
      const { front, body } = splitFrontMatter(doc.content);
      const n = neighbours(all, file);
      return <PageView path={file} body={body} front={front} prev={n.prev} next={n.next} position={n} siblings={n.siblings} />;
    }
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e; // let notFound() through
    return <StoreError error={e} />;
  }

  // Not a page: show it as a folder, if anything lives under it.
  if (!isFolderPath(joined) || !all.some((p) => p.startsWith(`${joined}/`))) notFound();
  return (
    <div>
      <Breadcrumbs path={joined} />
      <h1 className="mt-4 mb-8 text-h2 font-semibold tracking-tight text-text">{titleFromName(segs[segs.length - 1])}</h1>
      <FolderList view={folderView(all, joined)} />
    </div>
  );
}
