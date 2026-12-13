import { notFound } from "next/navigation";
import { requireMember } from "@/lib/vip/guard";
import { getTool } from "@/lib/vip/tools/registry";
import { CidrTool } from "@/components/vip/tools/CidrTool";
import { Tag } from "@/components/ui/Tag";

export const dynamic = "force-dynamic";
export const metadata = { title: "Subnet calculator" };

export default async function CidrPage() {
  const check = await requireMember("/vip/tools/cidr");
  if (check.status !== "member") return null;
  const tool = getTool("cidr");
  if (!tool || tool.status !== "available") notFound();
  return (
    <div className="max-w-3xl">
      <div className="mb-3 flex items-center gap-2"><Tag>{tool.layer}</Tag><Tag>Runs in browser</Tag></div>
      <h1 className="text-h2 font-semibold tracking-tight text-text">{tool.name}</h1>
      <p className="mt-3 mb-8 text-text-dim">{tool.summary}</p>
      <CidrTool />
    </div>
  );
}
