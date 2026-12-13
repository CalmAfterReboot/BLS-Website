"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { projectsFallback, type Project } from "@/data/projects-fallback";
import { Tag } from "@/components/ui/Tag";

function ProjectCard({ project }: { project: Project }) {
  return (
    <a
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col rounded-lg border border-border bg-surface p-6 hover:border-text-mute/60 transition-colors"
    >
      <div className="flex items-start justify-between gap-4">
        <h3 className="font-medium text-text">{project.name}</h3>
        <ArrowUpRight size={16} aria-hidden="true" className="flex-shrink-0 text-text-mute group-hover:text-accent transition-colors" />
      </div>
      <p className="mt-2 text-sm text-text-dim leading-relaxed">{project.description}</p>
      <div className="mt-auto pt-5 flex flex-wrap gap-1.5">
        {project.language && <Tag className="text-text">{project.language}</Tag>}
        {project.topics.slice(0, 4).map((topic) => (
          <Tag key={topic}>{topic}</Tag>
        ))}
      </div>
      <span className="sr-only"> (opens GitHub in a new tab)</span>
    </a>
  );
}

export function ProjectGrid() {
  const [projects, setProjects] = useState<Project[]>(projectsFallback);

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && Array.isArray(data) && data.length > 0) setProjects(data);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </div>
  );
}
