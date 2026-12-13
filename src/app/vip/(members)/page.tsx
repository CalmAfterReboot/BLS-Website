import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireMember } from "@/lib/vip/guard";
import { getContentProvider } from "@/lib/vip/content";
import { VIP_TOOLS } from "@/lib/vip/tools/registry";
import { PostList, ToolGrid } from "@/components/vip/Lists";

export const dynamic = "force-dynamic";

export default async function VipHome() {
  const check = await requireMember("/vip");
  if (check.status !== "member") return null;
  const posts = (await getContentProvider().listPosts()).slice(0, 3);
  const first = check.session.user.name?.split(" ")[0] ?? "there";

  return (
    <div className="space-y-16">
      <header>
        <h1 className="text-h2 font-semibold tracking-tight text-text">Welcome back, {first}</h1>
        <p className="mt-3 max-w-prose text-lg text-text-dim">
          Members-only write-ups, runbooks and platform tools. Content loads from a private source on each request and is never part of the public build.
        </p>
      </header>

      <section aria-labelledby="latest">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 id="latest" className="text-xl font-medium text-text">Latest posts</h2>
          <Link href="/vip/posts" className="inline-flex items-center gap-1 text-sm text-accent hover:text-accent-strong">All posts <ArrowRight size={13} /></Link>
        </div>
        <PostList posts={posts} />
      </section>

      <section aria-labelledby="tools">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 id="tools" className="text-xl font-medium text-text">Tools</h2>
          <Link href="/vip/tools" className="inline-flex items-center gap-1 text-sm text-accent hover:text-accent-strong">All tools <ArrowRight size={13} /></Link>
        </div>
        <ToolGrid tools={VIP_TOOLS} />
      </section>
    </div>
  );
}
