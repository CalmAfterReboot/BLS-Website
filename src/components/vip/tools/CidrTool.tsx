"use client";

import { useMemo, useState } from "react";
import { parseCidr } from "@/lib/vip/tools/cidr";

export function CidrTool() {
  const [value, setValue] = useState("10.20.0.0/22");
  const result = useMemo(() => parseCidr(value), [value]);

  return (
    <div className="rounded-lg border border-border bg-surface p-5">
      <label htmlFor="cidr" className="block text-sm font-medium text-text">IPv4 CIDR block</label>
      <input
        id="cidr"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        spellCheck={false}
        autoComplete="off"
        className="mt-2 w-full rounded-md border border-border bg-base px-3 py-2 font-mono text-sm text-text focus:border-accent focus:outline-none"
        aria-describedby="cidr-result"
      />
      <div id="cidr-result" aria-live="polite" className="mt-5">
        {"error" in result ? (
          <p className="text-sm text-status-warning">{result.error}</p>
        ) : (
          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
            {[
              ["Network", `${result.network}/${result.prefix}`],
              ["Subnet mask", result.mask],
              ["Broadcast", result.broadcast],
              ["Usable range", `${result.firstHost} – ${result.lastHost}`],
              ["Usable hosts", result.usableHosts.toLocaleString("en-GB")],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-text-mute">{k}</dt>
                <dd className="font-mono text-sm text-text">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
