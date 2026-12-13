import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireMember } from "@/lib/vip/guard";
import { AccessDenied, DemoBanner, MemberBar } from "@/components/vip/MemberChrome";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "Members", template: "%s | Members | Blue Layer Systems" },
  robots: { index: false, follow: false },
};

export default async function MembersLayout({ children }: { children: ReactNode }) {
  const check = await requireMember();
  const name = check.session.user.name || check.session.user.login || "member";
  return (
    <div className="px-6 lg:px-8 pt-32 pb-24">
      <div className="mx-auto max-w-6xl">
        {check.cfg.authMode === "demo" && <DemoBanner />}
        <MemberBar name={name} mode={check.cfg.authMode} />
        {check.status === "member" ? <div className="mt-10">{children}</div> : <AccessDenied name={name} />}
      </div>
    </div>
  );
}
