import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getMethodBySlug, listMethods } from "@/lib/methods";
import { MarkdownView } from "@/components/case-studies/MarkdownView";

export function generateStaticParams() {
  return listMethods().map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const method = getMethodBySlug(slug);
  if (!method) return { title: "Method not found" };
  return { title: method.meta.title, description: method.meta.intro };
}

export default async function MethodPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const method = getMethodBySlug(slug);
  if (!method) notFound();

  const body = method.body.replace(/^#\s+.*\n+/, "");

  return (
    <div className="min-h-screen pt-28 pb-24 px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/methods"
          className="inline-flex items-center gap-1 text-sm text-text-mute hover:text-text transition-colors mb-8"
        >
          <ArrowLeft size={12} /> Back to methods
        </Link>

        <h1 className="font-semibold text-3xl sm:text-4xl tracking-tight text-text mb-8 leading-tight">
          {method.meta.title}
        </h1>

        <MarkdownView source={body} />

        <footer className="mt-16 border-t border-border pt-6">
          <Link
            href="/methods"
            className="inline-flex items-center gap-1 text-sm text-text-mute hover:text-text transition-colors"
          >
            <ArrowLeft size={12} /> All methods
          </Link>
        </footer>
      </div>
    </div>
  );
}
