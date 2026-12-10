// The hero's signature element: the estate drawn as an exploded stack of
// layers, top to bottom, each labelled with the tools used at that layer.

const LAYERS = [
  { name: "Platform",            tools: "Kubernetes, ArgoCD, Terraform, GitHub Actions" },
  { name: "Cloud",               tools: "Azure landing zones, AKS, Virtual Desktop" },
  { name: "Identity & devices",  tools: "Entra ID, Intune, Conditional Access" },
  { name: "Network",             tools: "FortiGate, SD-WAN, site-to-site VPN" },
];

function Slab({ level }: { level: number }) {
  // level 0 = top of the stack (brightest)
  const alpha = [0.95, 0.7, 0.5, 0.34][level];
  return (
    <svg viewBox="0 0 200 116" className="w-full h-auto overflow-visible" aria-hidden="true">
      {/* left side face */}
      <path d="M0 50 100 100v16L0 66Z" fill={`rgb(var(--c-accent) / ${alpha * 0.35})`} />
      {/* right side face */}
      <path d="M200 50 100 100v16l100-50Z" fill={`rgb(var(--c-accent) / ${alpha * 0.22})`} />
      {/* top face */}
      <path
        d="M100 0 200 50 100 100 0 50Z"
        fill={`rgb(var(--c-accent) / ${alpha * 0.28})`}
        stroke={`rgb(var(--c-accent) / ${alpha})`}
        strokeWidth="1.25"
      />
    </svg>
  );
}

export function LayerStack() {
  return (
    <figure className="relative" aria-label="Layers of an IT estate, with the tools used at each">
      <ol className="relative">
        {LAYERS.map((layer, i) => (
          <li
            key={layer.name}
            className="layer-row grid grid-cols-[88px_1fr] sm:grid-cols-[minmax(140px,190px)_1fr] items-end gap-4 sm:gap-5 min-h-[60px] sm:min-h-0 sm:h-[84px]"
            style={{ zIndex: LAYERS.length - i, animationDelay: `${120 + i * 90}ms` }}
          >
            <div className="relative self-end">
              <Slab level={i} />
            </div>
            <div className="py-3 sm:py-0 sm:pb-6 border-b border-border/70">
              <p className="font-medium text-text">{layer.name}</p>
              <p className="text-sm text-text-dim">{layer.tools}</p>
            </div>
          </li>
        ))}
      </ol>
    </figure>
  );
}
