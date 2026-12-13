import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { formatDate, listPosts } from "@/lib/posts";

export const metadata = {
  title: "Posts",
  description: "Shorter notes on infrastructure, identity, cloud and platform work.",
};

export default async function PostsIndexPage() {
  const posts = await listPosts();

  return (
    <div className="min-h-screen pt-28 pb-24 px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-text-mute hover:text-text transition-colors mb-8"
        >
          <ArrowLeft size={12} /> Home
        </Link>

        <h1 className="font-semibold text-4xl tracking-tight text-text mb-4">Posts</h1>
        <p className="text-text-dim max-w-2xl mb-12">
          Shorter notes from the work: things learned, patterns worth keeping and tools worth knowing.
        </p>

        {posts.length === 0 ? (
          <p className="text-text-mute">Nothing published yet.</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {posts.map((p) => (
              <li key={p.slug}>
                <Link href={`/posts/${p.slug}`} className="group block py-6">
                  <div className="flex items-center gap-3 text-sm text-text-mute mb-2">
                    <time dateTime={p.date}>{formatDate(p.date)}</time>
                    <span aria-hidden>·</span>
                    <span className="font-mono text-xs text-accent">{p.layer}</span>
                  </div>
                  <h2 className="text-xl font-semibold text-text group-hover:text-accent transition-colors mb-2">
                    {p.title}
                  </h2>
                  <p className="text-text-dim">{p.summary}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
