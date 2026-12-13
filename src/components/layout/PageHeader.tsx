import type { ReactNode } from "react";

// Shared shell for the standalone pages: title, one-line purpose, content.
export function PageShell({
  title,
  intro,
  children,
  narrow = false,
}: {
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  narrow?: boolean;
}) {
  return (
    <div className="px-6 lg:px-8 pt-32 pb-24">
      <div className={`mx-auto ${narrow ? "max-w-3xl" : "max-w-6xl"}`}>
        <h1 className="text-h2 font-semibold tracking-tight text-text">{title}</h1>
        {intro && <p className="mt-4 text-lg text-text-dim leading-relaxed max-w-prose">{intro}</p>}
        <div className="mt-12">{children}</div>
      </div>
    </div>
  );
}
