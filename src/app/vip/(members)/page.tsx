import Link from "next/link";
import { Wrench } from "lucide-react";
import { requireOwner } from "@/lib/vip/guard";
import { getStore } from "@/lib/vip/content/store";
import { folderView } from "@/lib/vip/content/tree";
import { FolderList } from "@/components/vip/Views";
import { StoreError } from "@/components/vip/StoreError";

export const dynamic = "force-dynamic";

export default async function VipHome() {
  const check = await requireOwner("/vip");
  if (check.status !== "owner") return null;
  let paths: string[];
  try {
    paths = (await (await getStore()).list()).map((f) => f.path);
  } catch (e) {
    return <StoreError error={e} />;
  }
  const view = folderView(paths, "");

  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-h2 font-semibold tracking-tight text-text">Your private notes</h1>
        <p className="mt-3 max-w-prose text-lg text-text-dim">
          The platform design and the course, one page per section, with interview practice kept in its own folder. Open a folder and walk it with Next and Previous, or press Edit on any page.
        </p>
      </header>
      <FolderList view={view} />
      <Link href="/vip/tools" className="inline-flex items-center gap-1.5 text-sm text-text-mute hover:text-text">
        <Wrench size={14} aria-hidden="true" /> Tools
      </Link>
    </div>
  );
}
