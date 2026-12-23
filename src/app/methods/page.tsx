import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MethodList } from "@/components/sections/Methods";
import { listMethods } from "@/lib/methods";

export const metadata = {
  title: "Methods",
  description: "Engineering methods I use, explained and credited to the people who created them.",
};

export default function MethodsIndexPage() {
  return (
    <div className="min-h-screen pt-28 pb-24 px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-text-mute hover:text-text transition-colors mb-8"
        >
          <ArrowLeft size={12} /> Home
        </Link>

        <h1 className="font-semibold text-4xl tracking-tight text-text mb-4">Methods</h1>
        <p className="text-text-dim max-w-2xl mb-12">
          Ways of working I use and recommend, explained in my own words, with full credit to the
          people who created them and an honest look at the trade-offs.
        </p>

        <MethodList methods={listMethods()} />
      </div>
    </div>
  );
}
