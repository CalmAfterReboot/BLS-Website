import Link from "next/link";
import { Section, SectionHeader } from "@/components/sections/SectionHeader";
import { StatusPill, Tag } from "@/components/ui/Tag";

export function Tools() {
  return (
    <Section id="tools">
      <SectionHeader id="tools" title="Tools">
        Small utilities that come out of client work and are useful to share.
      </SectionHeader>
      <div className="lg:col-span-8">
        <Link
          href="/tools/audit-viewer"
          className="group block rounded-lg border border-border bg-surface p-6 sm:p-8 hover:border-text-mute/60 transition-colors"
        >
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="text-xl font-medium text-text">Estate Audit Viewer</h3>
            <StatusPill tone="warning">Beta</StatusPill>
          </div>
          <p className="mt-3 text-text-dim leading-relaxed max-w-prose">
            Drop in the JSON from the Estate Discovery PowerShell collectors and get a readable
            report of servers, workloads and findings. Files are read in your browser. Nothing is
            uploaded or stored.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-1.5">
              <Tag>PowerShell</Tag>
              <Tag>TypeScript</Tag>
              <Tag>React</Tag>
            </div>
            <span className="text-sm font-medium text-accent group-hover:text-accent-strong transition-colors">
              Open the viewer
            </span>
          </div>
        </Link>
      </div>
    </Section>
  );
}
