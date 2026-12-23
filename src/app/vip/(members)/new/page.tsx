import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/vip/guard";
import { editHref, fileNameFromTitle, isContentPath, isFolderPath } from "@/lib/vip/content/paths";

export const dynamic = "force-dynamic";
export const metadata = { title: "New page" };

async function start(formData: FormData) {
  "use server";
  const check = await requireOwner("/vip/new");
  if (check.status !== "owner") return;
  const folder = String(formData.get("folder") ?? "").trim().replace(/^\/+|\/+$/g, "");
  const title = String(formData.get("title") ?? "").trim().slice(0, 120);
  const name = fileNameFromTitle(title);
  const path = folder ? `${folder}/${name}` : name;
  if (!name || !isFolderPath(folder) || !isContentPath(path)) redirect(`/vip/new?error=1&folder=${encodeURIComponent(folder)}`);
  redirect(`${editHref(path)}?new=1&title=${encodeURIComponent(title)}`);
}

export default async function NewPage({ searchParams }: { searchParams: Promise<{ folder?: string; error?: string }> }) {
  const check = await requireOwner("/vip/new");
  if (check.status !== "owner") return null;
  const sp = await searchParams;
  const folder = typeof sp.folder === "string" && isFolderPath(sp.folder) ? sp.folder : "";
  const input = "mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-text focus:border-accent focus:outline-none";

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-semibold tracking-tight text-text">New page</h1>
      <p className="mt-2 text-text-dim">Start a page in any folder. A new folder name creates the folder. Start the title with a number, such as 05, to set its place in the walk-through.</p>
      {sp.error && <p role="alert" className="mt-4 text-sm text-status-blocker">Use letters, numbers and hyphens for the folder, and give the page a title.</p>}
      <form action={start} className="mt-6 space-y-4">
        <label className="block">
          <span className="text-sm text-text-mute">Folder (blank for the top level)</span>
          <input name="folder" defaultValue={folder} placeholder="design" pattern="[A-Za-z0-9_][A-Za-z0-9._\-/]*" className={input} />
        </label>
        <label className="block">
          <span className="text-sm text-text-mute">Title</span>
          <input name="title" required maxLength={120} placeholder="34 Notes on PIM" className={input} />
        </label>
        <button type="submit" className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-base hover:bg-accent-strong">Open the editor</button>
      </form>
    </div>
  );
}
