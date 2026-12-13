import { requireMember } from "@/lib/vip/guard";
import { VIP_TOOLS } from "@/lib/vip/tools/registry";
import { ToolGrid } from "@/components/vip/Lists";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tools" };

export default async function VipTools() {
  const check = await requireMember("/vip/tools");
  if (check.status !== "member") return null;
  return (
    <div>
      <h1 className="text-h2 font-semibold tracking-tight text-text">Tools</h1>
      <p className="mt-3 mb-8 max-w-prose text-text-dim">
        Small platform engineering utilities. Each one is a self-contained module; where possible they run entirely in your browser and send nothing to a server.
      </p>
      <ToolGrid tools={VIP_TOOLS} />
    </div>
  );
}
