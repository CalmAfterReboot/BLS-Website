import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireOwner } from "@/lib/vip/guard";
import { AccessDenied, AccountBox, DemoBanner, MemberBar } from "@/components/vip/MemberChrome";
import { Workspace } from "@/components/vip/workspace/Workspace";
import { getAssistantConfig } from "@/lib/vip/assistant/config";
import { MembersNav, type NavStep } from "@/components/vip/workspace/MembersNav";
import { getStore } from "@/lib/vip/content/store";

async function courseSteps(): Promise<NavStep[]> {
  type RawLesson = { title?: unknown; path?: unknown };
  type RawStep = { id?: unknown; title?: unknown; lessons?: RawLesson[] };
  try {
    const raw = (await (await getStore()).read("course/index.json"))?.content;
    const idx = raw ? (JSON.parse(raw) as { steps?: RawStep[] }) : null;
    return (idx?.steps ?? [])
      .filter((s): s is RawStep & { id: string; title: string } => typeof s.id === "string" && /^[A-Za-z0-9._-]+$/.test(s.id) && typeof s.title === "string")
      .map((s) => ({
        href: `/vip/read/course/steps/${s.id}`,
        title: s.title,
        lessons: (Array.isArray(s.lessons) ? s.lessons : [])
          .filter((l): l is { title: string; path: string } => typeof l.title === "string" && typeof l.path === "string" && /^[A-Za-z0-9._/-]+\.md$/.test(l.path) && !l.path.includes(".."))
          .map((l) => ({ href: `/vip/read/course/${l.path.replace(/\.md$/, "")}`, title: l.title })),
      }));
  } catch {
    return []; // the page itself shows any store error
  }
}

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "Members", template: "%s | Members | Blue Layer Systems" },
  robots: { index: false, follow: false },
};

export default async function MembersLayout({ children }: { children: ReactNode }) {
  const check = await requireOwner();
  const name = check.session.user.name || check.session.user.login || "owner";
  const chrome = (
    <>
      {check.cfg.authMode === "demo" && <DemoBanner />}
      <MemberBar name={name} mode={check.cfg.authMode} />
    </>
  );
  if (check.status !== "owner") {
    return (
      <div className="px-6 lg:px-8 pt-32 pb-24">
        <div className="mx-auto max-w-6xl">
          {chrome}
          <AccessDenied name={name} />
        </div>
      </div>
    );
  }
  // Only a yes or no about the assistant reaches the browser, never its settings.
  return (
    <div className="px-6 lg:px-8 2xl:px-10 pt-32 pb-24">
      <Workspace assistant={getAssistantConfig().enabled} nav={<><MembersNav steps={await courseSteps()} /><AccountBox name={name} mode={check.cfg.authMode} /></>}>
        {chrome}
        <div className="mt-10 xl:mt-0">{children}</div>
      </Workspace>
    </div>
  );
}
