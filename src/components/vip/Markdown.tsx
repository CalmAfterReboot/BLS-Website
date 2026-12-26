"use client";

import Link from "next/link";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Children, isValidElement, type ReactNode } from "react";
import { resolveImage, resolveLink } from "@/lib/vip/content/paths";
import { ReadAloudBar, ReadAloudButton, ReadPageButton } from "./ReadAloud";
import { codeKey, type Explanations } from "./codeKey";
import { CopyButton } from "./CopyButton";

// Renders members Markdown. Raw HTML in the source is not rendered (react-markdown
// default), so a page cannot inject script. Relative .md links go to the reader.

function text(node: ReactNode): string {
  return Children.toArray(node)
    .map((c) => (typeof c === "string" || typeof c === "number" ? String(c) : isValidElement(c) ? text((c.props as { children?: ReactNode }).children) : ""))
    .join("");
}

export const anchorId = (s: string) => s.toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/\s+/g, "-");

export function Markdown({ source, path, explanations }: { source: string; path: string; explanations?: Explanations }) {
  const heading = (Tag: "h1" | "h2" | "h3" | "h4", cls: string) =>
    function H({ children }: { children?: ReactNode }) {
      const title = text(children);
      return (
        <Tag id={anchorId(title)} className={`${cls} group/heading scroll-mt-24`}>
          {children}
          {Tag !== "h4" && <ReadAloudButton title={title} whole={Tag === "h1"} />}
        </Tag>
      );
    };

  const components: Components = {
    h1: heading("h1", "text-h2 font-semibold tracking-tight text-text mb-6"),
    h2: heading("h2", "text-xl font-semibold text-text mt-12 mb-4"),
    h3: heading("h3", "text-lg font-medium text-text mt-8 mb-3"),
    h4: heading("h4", "font-medium text-text mt-6 mb-2"),
    p: ({ children }) => <p className="text-text-dim leading-relaxed my-4">{children}</p>,
    ul: ({ children }) => <ul className="list-disc pl-6 my-4 space-y-1.5 text-text-dim marker:text-text-mute">{children}</ul>,
    ol: ({ children }) => <ol className="list-decimal pl-6 my-4 space-y-1.5 text-text-dim marker:text-text-mute">{children}</ol>,
    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
    strong: ({ children }) => <strong className="font-semibold text-text">{children}</strong>,
    blockquote: ({ children }) => <blockquote className="border-l-2 border-accent pl-4 my-4 text-text-dim">{children}</blockquote>,
    hr: () => <hr className="my-10 border-border" />,
    a: ({ href, children }) => {
      const url = resolveLink(path, href ?? "");
      if (url.startsWith("/")) return <Link href={url} className="text-accent hover:text-accent-strong underline underline-offset-4 decoration-accent/40">{children}</Link>;
      const external = /^https?:/i.test(url);
      return (
        <a href={url} className="text-accent hover:text-accent-strong underline underline-offset-4 decoration-accent/40" {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {children}
        </a>
      );
    },
    img: ({ src, alt }) => {
      const url = resolveImage(path, typeof src === "string" ? src : "");
      return (
        <a href={url} target="_blank" rel="noopener noreferrer" title="Open the picture full size" className="my-5 block">
          {/* Private pictures come from an owner-only route, so the image optimiser cannot fetch them. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={alt ?? ""} loading="lazy" className="h-auto max-w-full rounded-lg border border-border" />
        </a>
      );
    },
    code: ({ className, children }) => {
      const block = /language-/.test(className ?? "") || String(children).includes("\n");
      // One element per line, so a walkthrough can highlight the lines it is on.
      if (block)
        return (
          <code className={`${className ?? ""} font-mono text-[13px] leading-relaxed text-text`}>
            {String(children).split(/(?<=\n)/).map((line, i) => (
              <span key={i} data-line={i + 1}>{line}</span>
            ))}
          </code>
        );
      return <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.85em] text-text">{children}</code>;
    },
    pre: ({ children }) => {
      const lang = (() => {
        const c = Children.toArray(children)[0];
        const cls = isValidElement(c) ? ((c.props as { className?: string }).className ?? "") : "";
        return cls.replace("language-", "");
      })();
      const explain = explanations?.[codeKey(text(children))];
      const steps = Array.isArray(explain) ? explain : undefined;
      return (
        <div data-code data-lang={lang || undefined} data-explain={typeof explain === "string" ? explain : undefined} data-steps={steps && JSON.stringify(steps)} className="my-5 rounded-lg border border-border bg-surface-2 overflow-hidden">
          <div data-read-skip className="flex items-center justify-between border-b border-border px-4 py-1 font-mono text-[11px] text-text-mute">
            <span>{lang || "code"}</span>
            <CopyButton text={text(children)} />
          </div>
          <pre className="overflow-x-auto p-4">{children}</pre>
          {explain && (
            <details data-read-skip className="border-t border-border px-4 py-2 text-sm">
              <summary className="cursor-pointer text-text-mute hover:text-text">What this code does</summary>
              {steps ? (
                <ul className="mt-2 space-y-1.5 text-text-dim">
                  {steps.map(([from, to, say]) => (
                    <li key={`${from}-${to}`} className="leading-relaxed">
                      <span className="mr-2 font-mono text-[11px] text-text-mute">{from === to ? `line ${from}` : `lines ${from} to ${to}`}</span>
                      {say}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 leading-relaxed text-text-dim">{explain as string}</p>
              )}
            </details>
          )}
        </div>
      );
    },
    table: ({ children }) => (
      <div className="my-5 overflow-x-auto">
        <table className="w-full text-sm">{children}</table>
      </div>
    ),
    th: ({ children }) => <th className="border-b border-border py-2 pr-4 text-left font-normal text-text-mute align-bottom">{children}</th>,
    td: ({ children }) => <td className="border-b border-border/60 py-2 pr-4 text-text-dim align-top">{children}</td>,
  };

  return (
    <div data-markdown className="max-w-3xl">
      <ReadPageButton />
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {source}
      </ReactMarkdown>
      <ReadAloudBar />
    </div>
  );
}
