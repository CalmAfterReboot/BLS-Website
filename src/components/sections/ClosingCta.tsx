import Link from "next/link";

export function ClosingCta() {
  return (
    <section aria-labelledby="cta-title" className="px-6 lg:px-8 py-20 lg:py-24 border-t border-border">
      <div className="max-w-6xl mx-auto flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 id="cta-title" className="text-h2 font-semibold text-text">Hiring, or need a hand with an estate?</h2>
          <p className="mt-3 text-text-dim max-w-prose">Send a short note and I will reply by email.</p>
        </div>
        <Link
          href="/contact"
          className="inline-flex shrink-0 self-start md:self-auto px-5 py-3 rounded-md bg-accent text-base font-medium hover:bg-accent-strong transition-colors"
        >
          Get in touch
        </Link>
      </div>
    </section>
  );
}
