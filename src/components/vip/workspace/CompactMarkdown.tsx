"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Children, isValidElement, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

// Small Markdown renderer for the side panel: answers and reference sheets.
// Raw HTML is not rendered (react-markdown default). Every code block has a
// copy button, because the point is to paste commands into a terminal.

function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : isValidElement(c) ? textOf((c.props as { children?: ReactNode }).children) : ""))
    .join("");
}

function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(text.replace(/\n$/, "")).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1200);
        });
      }}
      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-text-mute hover:text-text hover:bg-surface"
      aria-label="Copy code"
    >
      {done ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
      {done ? "Copied" : "Copy"}
    </button>
  );
}

const components: Components = {
  h1: ({ children }) => <h3 className="mt-2 mb-3 text-surface font-semibold text-text">{children}</h3>,
  h2: ({ children }) => <h4 className="mt-5 mb-2 text-sm font-semibold text-text">{children}</h4>,
  h3: ({ children }) => <h5 className="mt-4 mb-1.5 text-sm font-medium text-text">{children}</h5>,
  h4: ({ children }) => <h6 className="mt-3 mb-1 text-sm font-medium text-text">{children}</h6>,
  p: ({ children }) => <p className="my-2 text-sm leading-relaxed text-text-dim">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5 text-sm text-text-dim marker:text-text-mute">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5 text-sm text-text-dim marker:text-text-mute">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-text">{children}</strong>,
  blockquote: ({ children }) => <blockquote className="my-2 border-l-2 border-accent pl-3 text-sm text-text-dim">{children}</blockquote>,
  hr: () => <hr className="my-4 border-border" />,
  a: ({ href, children }) => {
    const safe = typeof href === "string" && /^(https?:|\/|#)/i.test(href) ? href : undefined;
    const external = !!safe && /^https?:/i.test(safe);
    return (
      <a href={safe} className="text-accent underline underline-offset-2 decoration-accent/40 hover:text-accent-strong" {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        {children}
      </a>
    );
  },
  code: ({ className, children }) => {
    const block = /language-/.test(className ?? "") || String(children).includes("\n");
    if (block) return <code className={`${className ?? ""} font-mono text-[12px] leading-relaxed text-text`}>{children}</code>;
    return <code className="rounded bg-surface-2 px-1 py-0.5 font-mono text-[0.85em] text-text">{children}</code>;
  },
  pre: ({ children }) => {
    const first = Children.toArray(children)[0];
    const props = isValidElement(first) ? (first.props as { className?: string; children?: ReactNode }) : {};
    const lang = (props.className ?? "").replace("language-", "");
    return (
      <div className="my-2.5 overflow-hidden rounded-md border border-border bg-surface-2">
        <div className="flex items-center justify-between border-b border-border px-2.5 py-1">
          <span className="font-mono text-[10px] text-text-mute">{lang || "code"}</span>
          <CopyButton text={textOf(props.children)} />
        </div>
        <pre className="overflow-x-auto p-2.5">{children}</pre>
      </div>
    );
  },
  table: ({ children }) => (
    <div className="my-2.5 overflow-x-auto">
      <table className="w-full text-[13px]">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-border py-1.5 pr-3 text-left font-normal text-text-mute align-bottom">{children}</th>,
  td: ({ children }) => <td className="border-b border-border/60 py-1.5 pr-3 align-top text-text-dim">{children}</td>,
};

export function CompactMarkdown({ source }: { source: string }) {
  return (
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {source}
    </ReactMarkdown>
  );
}
