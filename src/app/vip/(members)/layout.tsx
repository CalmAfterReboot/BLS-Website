import type { Metadata } from "next";
import type { ReactNode } from "react";
import { requireOwner } from "@/lib/vip/guard";
import { AccessDenied, DemoBanner, MemberBar } from "@/components/vip/MemberChrome";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "Members", template: "%s | Members | Blue Layer Systems" },
  robots: { index: false, follow: false },
};

export default async function MembersLayout({ children }: { children: ReactNode }) {
  const check = await requireOwner();
  const name = check.session.user.name || check.session.user.login || "owner";
  return (
    <div className="px-6 lg:px-8 pt-32 pb-24">
      <div className="mx-auto max-w-6xl">
        {check.cfg.authMode === "demo" && <DemoBanner />}
        <MemberBar name={name} mode={check.cfg.authMode} />
        {check.status === "owner" ? <div className="mt-10">{children}</div> : <AccessDenied name={name} />}
      </div>
    </div>
  );
}
