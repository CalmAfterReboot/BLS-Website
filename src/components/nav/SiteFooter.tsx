import Link from "next/link";
import { LayerMark } from "@/components/brand/LayerMark";
import { features, identity } from "@/config/bls.config";
import { getVipConfig } from "@/lib/vip/config";

export function SiteFooter() {
  const members = getVipConfig().enabled;
  return (
    <footer className="border-t border-border mt-8">
      <div className="max-w-6xl mx-auto px-6 lg:px-8 py-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <LayerMark />
          <p className="text-sm text-text-dim">
            {identity.footer_tagline}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-text-mute">
          <a href={identity.github} className="hover:text-text transition-colors" rel="noopener noreferrer" target="_blank">GitHub</a>
          <a href={identity.linkedin} className="hover:text-text transition-colors" rel="noopener noreferrer" target="_blank">LinkedIn</a>
          {features.showAbout && (
            <Link href="/about" className="hover:text-text transition-colors">About</Link>
          )}
          <Link href="/contact" className="hover:text-text transition-colors">Contact</Link>
          {members && <Link href="/vip" className="hover:text-text transition-colors" rel="nofollow">Members area</Link>}
          <span>© {new Date().getFullYear()} Blue Layer Systems</span>
        </div>
      </div>
    </footer>
  );
}
