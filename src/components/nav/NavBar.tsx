"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { cn } from "@/lib/cn";
import { Menu, X } from "lucide-react";
import { LayerMark } from "@/components/brand/LayerMark";
import { features } from "@/config/bls.config";

interface NavItem {
  id: string;
  label: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: "case-studies", label: "Case studies", href: "/case-studies" },
  { id: "methods",      label: "Methods",      href: "/methods" },
  { id: "projects",     label: "Projects",     href: "/projects" },
  { id: "architecture", label: "Architecture", href: "/architecture" },
  { id: "platform",     label: "Platform",     href: "/platform" },
  { id: "tools",        label: "Tools",        href: "/tools" },
  ...(features.showAbout ? [{ id: "about", label: "About", href: "/about" }] : []),
];

const COURSE: NavItem = { id: "course", label: "Course", href: "/vip/read/course" };

/**
 * `members` is true only when the private area is switched on. The Course link
 * then appears for a signed-in owner (only the owner can sign in), and never
 * for visitors, who would meet only a sign-in page.
 */
export function NavBar({ members = false }: { members?: boolean }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setMobileOpen(false), [pathname]);

  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    if (!members) return;
    let live = true;
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => live && setSignedIn(Boolean(s?.user)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [members, pathname]);
  const items: NavItem[] = signedIn ? [...NAV_ITEMS, COURSE] : NAV_ITEMS;

  const isActive = (item: NavItem) =>
    (pathname === item.href || pathname.startsWith(`${item.href}/`));

  return (
    <header
      className={cn(
        "fixed top-0 inset-x-0 z-40 transition-colors duration-200",
        scrolled || mobileOpen
          ? "bg-base/90 backdrop-blur-md border-b border-border"
          : "bg-transparent border-b border-transparent"
      )}
    >
      <nav
        aria-label="Main"
        className={cn("mx-auto px-6 lg:px-8 h-16 flex items-center justify-between", pathname.startsWith("/vip") ? "max-w-[1920px] 2xl:px-10" : "max-w-6xl")}
      >
        <Link href="/" className="flex items-center gap-2.5 text-text">
          <LayerMark />
          <span className="font-medium tracking-tight whitespace-nowrap">Blue Layer Systems</span>
        </Link>

        <div className="hidden lg:flex items-center gap-1">
          {items.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive(item) ? "page" : undefined}
              className={cn(
                "px-3 py-2 rounded-md text-sm whitespace-nowrap transition-colors",
                isActive(item) ? "text-text bg-surface-2" : "text-text-dim hover:text-text"
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/contact"
            className="ml-3 px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap bg-accent text-base hover:bg-accent-strong transition-colors"
          >
            Get in touch
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden -mr-2 p-2 text-text"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {mobileOpen && (
        <div id="mobile-menu" className="lg:hidden border-t border-border">
          <div className="flex flex-col px-6 py-4 gap-1">
            {[...items, { id: "contact", label: "Get in touch", href: "/contact" }].map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive(item) ? "page" : undefined}
                className={cn(
                  "py-3 text-base transition-colors",
                  isActive(item) ? "text-text" : "text-text-dim hover:text-text"
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
