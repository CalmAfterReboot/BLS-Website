/**
 * The runner's origin from RUNNER_URL, or "" when unset or unusable. It must be
 * https (http only on this machine). Shared by next.config.mjs and the pages.
 * @param {string | undefined} value
 * @returns {string}
 */
export function runnerOrigin(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    return url.protocol === "https:" || (local && url.protocol === "http:") ? url.origin : "";
  } catch {
    return "";
  }
}
