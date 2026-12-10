import type { ReactNode } from "react";

// Left column of the two-column section layout: heading, one-line purpose,
// optional link. Content sits in the right column on large screens.
export function SectionHeader({
  id,
  title,
  children,
  action,
}: {
  id: string;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="lg:col-span-4 lg:sticky lg:top-24 self-start">
      <h2 id={`${id}-title`} className="text-h2 font-semibold text-text">
        {title}
      </h2>
      {children && (
        <p className="mt-3 text-text-dim leading-relaxed max-w-md">{children}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Section({
  id,
  children,
  className = "",
}: {
  id: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`px-6 lg:px-8 py-20 lg:py-28 border-t border-border ${className}`}
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
        {children}
      </div>
    </section>
  );
}
