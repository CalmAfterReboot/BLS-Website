import Link from "next/link";
import { availability } from "@/config/bls.config";
import { LayerStack } from "@/components/sections/LayerStack";

export function Hero() {
  return (
    <section id="hero" className="px-6 lg:px-8 pt-32 pb-20 lg:pt-40 lg:pb-28">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-12 items-center">
        <div className="lg:col-span-7">
          <p className="flex items-center gap-2.5 text-sm text-text-dim mb-6">
            {availability.open_to_work && (
              <span className="relative inline-flex h-2 w-2 rounded-full bg-status-ok" aria-hidden="true" />
            )}
            Mihai Ferencz, infrastructure and platform engineer
            {availability.open_to_work && <span className="sr-only">, available for work</span>}
          </p>

          <h1 className="text-display font-semibold text-text max-w-[16ch]">
            I build and run the layers a business depends on.
          </h1>

          <p className="mt-6 text-lg text-text-dim leading-relaxed max-w-[56ch]">
            Network, identity, cloud and platform. Five years across MSP estates, more than
            50 client tenants and NHS-scale device rollouts. I write up what broke, why, and
            how it was fixed.
          </p>

          <div className="mt-9 flex flex-wrap gap-3">
            <Link
              href="/case-studies"
              className="inline-flex items-center px-5 py-3 rounded-md bg-accent text-base font-medium hover:bg-accent-strong transition-colors"
            >
              Read the case studies
            </Link>
            <Link
              href="/#contact"
              className="inline-flex items-center px-5 py-3 rounded-md border border-border text-text hover:border-text-mute hover:bg-surface transition-colors"
            >
              Get in touch
            </Link>
          </div>

          <dl className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 text-sm">
            <div>
              <dt className="text-text-mute">Based in</dt>
              <dd className="text-text mt-0.5">Carlisle, UK</dd>
            </div>
            <div>
              <dt className="text-text-mute">Works</dt>
              <dd className="text-text mt-0.5">Remote or hybrid</dd>
            </div>
            <div>
              <dt className="text-text-mute">Right to work</dt>
              <dd className="text-text mt-0.5">Full UK</dd>
            </div>
          </dl>
        </div>

        <div className="lg:col-span-5">
          <LayerStack />
        </div>
      </div>
    </section>
  );
}
