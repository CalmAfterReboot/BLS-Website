"use client";

import { useState } from "react";
import { Github, Linkedin, Mail } from "lucide-react";
import { identity } from "@/config/bls.config";
import { Section, SectionHeader } from "@/components/sections/SectionHeader";

type Status = "idle" | "sending" | "sent" | "error";

const field =
  "w-full rounded-md bg-surface border border-border px-4 py-3 text-text placeholder:text-text-mute focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/25 transition-colors";

export function Contact() {
  const [status, setStatus] = useState<Status>("idle");
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setStatus("sent");
        setForm({ name: "", email: "", message: "" });
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  const links = [
    { label: "Email", value: identity.email, href: `mailto:${identity.email}`, Icon: Mail },
    { label: "LinkedIn", value: identity.linkedin_handle, href: identity.linkedin, Icon: Linkedin },
    { label: "GitHub", value: identity.github_handle, href: identity.github, Icon: Github },
  ];

  return (
    <Section id="contact">
      <SectionHeader id="contact" title="Get in touch">
        Hiring for a cloud, platform or infrastructure role, or need a hand with an estate?
        Send a note and I will reply by email.
      </SectionHeader>

      <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-5 gap-10">
        <form onSubmit={handleSubmit} className="md:col-span-3 space-y-5" >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label htmlFor="contact-name" className="block text-sm text-text-dim mb-2">Name</label>
              <input
                id="contact-name"
                type="text"
                autoComplete="name"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className={field}
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-sm text-text-dim mb-2">Email</label>
              <input
                id="contact-email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className={field}
              />
            </div>
          </div>
          <div>
            <label htmlFor="contact-message" className="block text-sm text-text-dim mb-2">Message</label>
            <textarea
              id="contact-message"
              required
              rows={6}
              placeholder="The role, the project, or the problem"
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              className={`${field} resize-y`}
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={status === "sending"}
              className="inline-flex items-center px-5 py-3 rounded-md bg-accent text-base font-medium hover:bg-accent-strong transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {status === "sending" ? "Sending…" : "Send message"}
            </button>
            <p role="status" aria-live="polite" className="text-sm">
              {status === "sent" && <span className="text-status-ok">Message sent. I will reply by email.</span>}
              {status === "error" && (
                <span className="text-status-blocker">
                  The message did not send. Try again, or email{" "}
                  <a href={`mailto:${identity.email}`} className="underline underline-offset-4">{identity.email}</a>.
                </span>
              )}
            </p>
          </div>
        </form>

        <div className="md:col-span-2 space-y-8">
          <ul className="space-y-4">
            {links.map(({ label, value, href, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target={href.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3"
                >
                  <Icon size={18} aria-hidden="true" className="mt-0.5 text-text-mute group-hover:text-accent transition-colors" />
                  <span>
                    <span className="block text-sm text-text-mute">{label}</span>
                    <span className="block text-text group-hover:text-accent-strong transition-colors break-words">{value}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <dl className="space-y-3 text-sm border-t border-border pt-6">
            <div className="flex justify-between gap-4">
              <dt className="text-text-mute">Location</dt>
              <dd className="text-text text-right">{identity.location}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-text-mute">Working pattern</dt>
              <dd className="text-text text-right">Remote or hybrid</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-text-mute">Right to work</dt>
              <dd className="text-text text-right">Full UK</dd>
            </div>
          </dl>
        </div>
      </div>
    </Section>
  );
}
