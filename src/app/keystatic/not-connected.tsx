export function EditorNotConnected() {
  return (
    <div className="min-h-full bg-base text-text flex items-center justify-center px-6">
      <div className="max-w-lg">
        <h1 className="font-semibold text-2xl tracking-tight mb-4">Editor not connected yet</h1>
        <p className="text-text-dim mb-4">
          The content editor saves posts as commits to the site&apos;s GitHub repository. It needs a
          GitHub App before it can sign you in on a deployed site.
        </p>
        <p className="text-text-dim">
          Run the site locally with <code className="font-mono text-accent">npm run dev</code>, open{" "}
          <code className="font-mono text-accent">/keystatic</code>, and follow the steps in{" "}
          <code className="font-mono text-accent">docs/cms.md</code>.
        </p>
      </div>
    </div>
  );
}
