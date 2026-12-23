// Shapes and trims the visitor's chat history before it leaves the website.
// Only "user" and "assistant" turns pass, and sizes are capped, so a caller
// cannot add their own instructions or send an oversized request.

export const MAX_MESSAGES = 8;
export const MAX_CHARS_PER_MESSAGE = 1000;
export const MAX_TOTAL_CHARS = 6000;

export type ChatTurn = { role: "user" | "assistant"; content: string };

export function cleanMessages(input: unknown): ChatTurn[] | null {
  if (!Array.isArray(input)) return null;
  const out: ChatTurn[] = [];
  for (const m of input.slice(-MAX_MESSAGES)) {
    if (typeof m !== "object" || m === null) return null;
    const { role, content } = m as { role?: unknown; content?: unknown };
    if (role !== "user" && role !== "assistant") return null;
    if (typeof content !== "string") return null;
    const text = content.trim().slice(0, MAX_CHARS_PER_MESSAGE);
    if (text) out.push({ role, content: text });
  }
  while (out.length && out[0].role !== "user") out.shift();
  if (!out.length || out[out.length - 1].role !== "user") return null;
  let total = out.reduce((n, m) => n + m.content.length, 0);
  while (total > MAX_TOTAL_CHARS && out.length > 1) total -= out.shift()!.content.length;
  return out;
}
