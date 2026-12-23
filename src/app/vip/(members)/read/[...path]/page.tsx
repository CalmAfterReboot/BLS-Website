import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/vip/guard";
import { getStore, type ContentStore } from "@/lib/vip/content/store";
import { isFolderPath, segmentsToPath } from "@/lib/vip/content/paths";
import { courseTitles, folderView, neighbours, splitFrontMatter, titleFor, type Titles } from "@/lib/vip/content/tree";
import { Breadcrumbs, FolderList, PageView } from "@/components/vip/Views";
import { parseExplanations, type Explanations } from "@/components/vip/codeKey";
import { StoreError } from "@/components/vip/StoreError";

export const dynamic = "force-dynamic";

// Plain explanations of a page's code blocks, written ahead of time and kept
// beside the content in explain/<page>.json, keyed by codeKey(). Optional.
async function readExplanations(store: ContentStore, file: string, body: string): Promise<Explanations> {
  if (!body.includes("```")) return {};
  try {
    const found = await store.read(`explain/${file.replace(/\.md$/, ".json")}`);
    const data: unknown = found ? JSON.parse(found.content) : {};
    return parseExplanations(data);
  } catch (e) {
    console.error("explanations", file, e instanceof Error ? e.message : e);
    return {};
  }
}

export default async function ReadPage({ params }: { params: Promise<{ path: string[] }> }) {
  const { path: segs } = await params;
  const joined = segs.join("/");
  const check = await requireOwner(`/vip/read/${joined}`);
  if (check.status !== "owner") return null;

  let all: string[];
  let titles: Titles = {};
  try {
    const store = await getStore();
    all = (await store.list()).map((f) => f.path);
    if (joined.startsWith("course")) titles = courseTitles((await store.read("course/index.json"))?.content ?? null);
    const file = segmentsToPath(segs);
    if (file && all.includes(file)) {
      const doc = await store.read(file);
      if (!doc) notFound();
      const { front, body } = splitFrontMatter(doc.content);
      const n = neighbours(all, file);
      const explanations = await readExplanations(store, file, body);
      return <PageView path={file} body={body} front={front} prev={n.prev} next={n.next} position={n} siblings={n.siblings} titles={titles} explanations={explanations} />;
    }
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e; // let notFound() through
    return <StoreError error={e} />;
  }

  // Not a page: show it as a folder, if anything lives under it.
  if (!isFolderPath(joined) || !all.some((p) => p.startsWith(`${joined}/`))) notFound();
  return (
    <div>
      <Breadcrumbs path={joined} titles={titles} />
      <h1 className="mt-4 mb-8 text-h2 font-semibold tracking-tight text-text">{titleFor(joined, titles)}</h1>
      <FolderList view={folderView(all, joined, titles)} />
    </div>
  );
}
