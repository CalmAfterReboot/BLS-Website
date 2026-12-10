// Three offset slabs: the "layers" in Blue Layer Systems.
export function LayerMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 3 21 7.5 12 12 3 7.5Z" fill="rgb(var(--c-accent))" />
      <path d="M3 11.5 12 16l9-4.5" fill="none" stroke="rgb(var(--c-accent) / 0.7)" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M3 15.5 12 20l9-4.5" fill="none" stroke="rgb(var(--c-accent) / 0.4)" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
