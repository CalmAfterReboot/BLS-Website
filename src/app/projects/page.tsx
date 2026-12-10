import { PageShell } from "@/components/layout/PageHeader";
import { ProjectGrid } from "@/components/sections/Projects";
import { identity } from "@/config/bls.config";

export const metadata = {
  title: "Projects",
  description: "Infrastructure as code and platform projects built and run in a home lab that mirrors production.",
};

export default function ProjectsPage() {
  return (
    <PageShell
      title="Projects"
      intro="Infrastructure as code and platform work, built and run in a home lab that mirrors production patterns."
    >
      <ProjectGrid />
      <p className="mt-10 text-sm">
        <a
          href={identity.github}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent hover:text-accent-strong underline underline-offset-4 decoration-accent/40"
        >
          All repositories on GitHub
        </a>
      </p>
    </PageShell>
  );
}
