import type { Config } from "tailwindcss";

// Blue Layer Systems design tokens. Values live in globals.css as CSS custom
// properties so components, inline styles and Tailwind classes share one source.
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
        // legacy aliases
        display: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        base: v("c-base"),
        surface: v("c-surface"),
        "surface-2": v("c-surface-2"),
        border: v("c-border"),
        text: {
          DEFAULT: v("c-text"),
          dim: v("c-text-dim"),
          mute: v("c-text-mute"),
        },
        accent: {
          DEFAULT: v("c-accent"),
          strong: v("c-accent-strong"),
          soft: v("c-accent-soft"),
          // legacy names, mapped onto the new palette
          olive: v("c-accent"),
          "olive-dim": v("c-accent-soft"),
          amber: v("c-warn"),
          rust: v("c-blocker"),
          steel: v("c-info"),
        },
        status: {
          blocker: v("c-blocker"),
          warning: v("c-warn"),
          info: v("c-info"),
          ok: v("c-ok"),
        },
      },
      fontSize: {
        // Modular scale (1.25) for headings
        "display": ["clamp(2.5rem, 1.6rem + 3.6vw, 4.25rem)", { lineHeight: "1.04", letterSpacing: "-0.025em" }],
        "h2": ["clamp(1.75rem, 1.4rem + 1.2vw, 2.25rem)", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
      },
      maxWidth: {
        prose: "68ch",
      },
    },
  },
  plugins: [],
};

export default config;
