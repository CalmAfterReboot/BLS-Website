import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { formatDate, getPost, listPosts } from "@/lib/posts";
import { MarkdownView } from "@/components/case-studies/MarkdownView";

export async function generateStaticParams() {
  return (await listPosts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: "Post not found" };
  return { title: post.meta.title, description: post.meta.summary };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <div className="min-h-screen pt-28 pb-24 px-6 lg:px-8">
      <article className="max-w-3xl mx-auto">
        <Link
          href="/posts"
          className="inline-flex items-center gap-1 text-sm text-text-mute hover:text-text transition-colors mb-8"
        >
          <ArrowLeft size={12} /> All posts
        </Link>

        <div className="flex items-center gap-3 text-sm text-text-mute mb-4">
          <time dateTime={post.meta.date}>{formatDate(post.meta.date)}</time>
          <span aria-hidden>·</span>
          <span className="font-mono text-xs text-accent">{post.meta.layer}</span>
        </div>
        <h1 className="font-semibold text-3xl sm:text-4xl tracking-tight text-text mb-4 leading-tight">
          {post.meta.title}
        </h1>
        <p className="text-text-dim mb-10">{post.meta.summary}</p>

        <MarkdownView source={post.body} />
      </article>
    </div>
  );
}
