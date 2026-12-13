import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireMember } from "@/lib/vip/guard";
import { getContentProvider } from "@/lib/vip/content";
import { SLUG_RE } from "@/lib/vip/content/types";
import { MarkdownView } from "@/components/case-studies/MarkdownView";
import { Tag } from "@/components/ui/Tag";
import { formatDate } from "@/components/vip/Lists";

export const dynamic = "force-dynamic";
// Never prerender member pages, whatever params exist.
export const dynamicParams = true;

export default async function VipPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const check = await requireMember(SLUG_RE.test(slug) ? `/vip/posts/${slug}` : "/vip/posts");
  if (check.status !== "member") return null;
  if (!SLUG_RE.test(slug)) notFound();
  const post = await getContentProvider().getPost(slug);
  if (!post) notFound();

  return (
    <article className="max-w-3xl">
      <Link href="/vip/posts" className="mb-8 inline-flex items-center gap-1 text-sm text-text-mute hover:text-text transition-colors">
        <ArrowLeft size={12} /> All posts
      </Link>
      <div className="mb-4 flex items-center gap-3 text-xs text-text-mute">
        <Tag>{post.layer}</Tag>
        <time dateTime={post.date}>{formatDate(post.date)}</time>
      </div>
      <h1 className="text-3xl font-semibold tracking-tight text-text sm:text-4xl">{post.title}</h1>
      {post.summary && <p className="mt-3 mb-10 text-text-dim">{post.summary}</p>}
      <MarkdownView source={post.body} />
    </article>
  );
}
