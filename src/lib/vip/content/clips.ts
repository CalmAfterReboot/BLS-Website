// Lesson audio made ahead of time (scripts/make-lesson-audio.mjs). A clip is
// named after the voice and the exact sentence, so an edited sentence simply has
// no clip and is made live in the browser. Shared by the page, the route and the
// script.
export const CLIP_BRANCH = "audio";
export const CLIP_KEY = /^[0-9a-f]{32}$/;
export const clipPath = (key: string) => `clips/${key.slice(0, 2)}/${key}.mp3`;

export async function clipKey(voice: string, text: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${voice}\n${text}`));
  return Array.from(new Uint8Array(hash).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}
