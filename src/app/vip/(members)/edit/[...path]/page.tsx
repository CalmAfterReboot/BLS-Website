import { notFound } from "next/navigation";
import { requireOwner } from "@/lib/vip/guard";
import { getStore } from "@/lib/vip/content/store";
import { segmentsToPath } from "@/lib/vip/content/paths";
import { Breadcrumbs } from "@/components/vip/Views";
import { Editor } from "@/components/vip/Editor";
import { StoreError } from "@/components/vip/StoreError";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit" };

export default async function EditPage({
  params,
  searchParams,
}: {
  params: Promise<{ path: string[] }>;
  searchParams: Promise<{ new?: string; title?: string }>;
}) {
  const { path: segs } = await params;
  const check = await requireOwner(`/vip/edit/${segs.join("/")}`);
  if (check.status !== "owner") return null;
  const path = segmentsToPath(segs);
  if (!path) notFound();
  const sp = await searchParams;

  let initial = "";
  let sha: string | null = null;
  try {
    const doc = await (await getStore()).read(path);
    if (doc) {
      initial = doc.content;
      sha = doc.sha;
    } else if (sp.new === "1") {
      const title = typeof sp.title === "string" ? sp.title.replace(/[\r\n#]/g, "").slice(0, 120).trim() : "";
      initial = `# ${title || "New page"}\n\n`;
    } else {
      notFound();
    }
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e;
    return <StoreError error={e} />;
  }

  return (
    <div>
      <Breadcrumbs path={path} />
      <h1 className="mt-4 mb-6 text-2xl font-semibold tracking-tight text-text">{sha ? "Edit page" : "New page"}</h1>
      <Editor path={path} initial={initial} initialSha={sha} />
    </div>
  );
}
