// Names a code block by what is in it, so a written explanation stays with its
// block wherever it moves and drops away when the code changes (FNV-1a).
export function codeKey(code: string): string {
  const clean = code.replace(/\r/g, "").replace(/[ \t]+$/gm, "").trim();
  let h = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(clean)) h = Math.imul(h ^ byte, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, "0");
}

// A block's explanation: one paragraph, or a walk through it as
// [first line, last line, what to say], counting lines from 1.
export type Step = [number, number, string];
export type Explanations = Record<string, string | Step[]>;

const isStep = (s: unknown): s is Step => Array.isArray(s) && Number.isInteger(s[0]) && Number.isInteger(s[1]) && typeof s[2] === "string";

export function parseExplanations(data: unknown): Explanations {
  if (!data || typeof data !== "object") return {};
  return Object.fromEntries(
    Object.entries(data).filter((e): e is [string, string | Step[]] => typeof e[1] === "string" || (Array.isArray(e[1]) && e[1].every(isStep))),
  );
}
