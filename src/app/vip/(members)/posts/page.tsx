import { requireMember } from "@/lib/vip/guard";
import { getContentProvider } from "@/lib/vip/content";
import { PostList } from "@/components/vip/Lists";

export const dynamic = "force-dynamic";
export const metadata = { title: "Posts" };

export default async function VipPosts() {
  const check = await requireMember("/vip/posts");
  if (check.status !== "member") return null;
  const posts = await getContentProvider().listPosts();
  return (
    <div>
      <h1 className="text-h2 font-semibold tracking-tight text-text">Posts</h1>
      <p className="mt-3 mb-8 max-w-prose text-text-dim">Runbooks, checklists and longer write-ups that are not on the public site.</p>
      <PostList posts={posts} />
    </div>
  );
}
