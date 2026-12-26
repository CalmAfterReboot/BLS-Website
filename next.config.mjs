/** @type {import('next').NextConfig} */

import { runnerOrigin } from "./src/lib/vip/runner.mjs";

const isDev = process.env.NODE_ENV !== "production";

// Where lesson exercises compile and run (runner/). Every page may frame it,
// because a visitor can move to the members area without a full page load.
const runner = runnerOrigin(process.env.RUNNER_URL);

// Content-Security-Policy tuned to what this site actually loads:
// - next/font self-hosts fonts (same-origin) → font-src 'self'
// - the browser only calls this site's own routes (the chat goes through /api/chat) → connect-src
// - GitHub avatars are the only remote images → img-src
// - 'unsafe-inline' is required for Next's streaming bootstrap script and the
//   app's inline style attributes; 'unsafe-eval' is added in dev only (HMR).
const policy = ({ wasm = false, connect = "'self'" } = {}) => [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${wasm ? " 'wasm-unsafe-eval'" : ""}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "media-src 'self' blob:",
  "img-src 'self' data: blob: https://avatars.githubusercontent.com https://raw.githubusercontent.com",
  "font-src 'self' data:",
  `connect-src ${connect}`,
  `frame-src 'self'${runner ? ` ${runner}` : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  // OAuth sign-in for the members area posts to /vip/sign-in, which redirects
  // to the provider; browsers apply form-action to that redirect.
  "form-action 'self' https://github.com https://gitlab.com",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");
const csp = policy();

// The members area's natural voice runs the open Kokoro speech model in a
// worker: it needs WebAssembly ('wasm-unsafe-eval') and downloads the model
// once from Hugging Face (huggingface.co, which redirects file downloads to
// *.hf.co). Only the private pages and the script chunks (whose policy applies
// only when one runs as a worker) get this; public pages keep the strict one.
const voiceCsp = policy({ wasm: true, connect: "'self' https://huggingface.co https://*.hf.co" });

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "raw.githubusercontent.com" },
    ],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "motion"],
  },
  // Audio for the public pages lives on the repository's "audio" branch, so it
  // does not bloat the site; the browser asks this site for it.
  async rewrites() {
    return [{ source: "/read-aloud/:shard/:file", destination: "https://raw.githubusercontent.com/CalmAfterReboot/BLS-Website/audio/clips/:shard/:file" }];
  },
  async headers() {
    // Later entries override earlier ones for the same header.
    // Cross-origin isolation lets the voice model use several processor
    // threads (shared memory). "credentialless" keeps cross-origin images
    // such as GitHub avatars working without them opting in.
    const isolated = [
      { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      { key: "Cross-Origin-Embedder-Policy", value: "credentialless" },
    ];
    const voice = [{ key: "Content-Security-Policy", value: voiceCsp }, ...isolated];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/vip", headers: voice },
      { source: "/vip/:path*", headers: voice },
      { source: "/_next/static/chunks/:path*", headers: voice },
      { source: "/vip-tts/:path*", headers: isolated },
      // A picture opened on its own (an SVG in particular) can run nothing.
      { source: "/api/vip/image", headers: [{ key: "Content-Security-Policy", value: "default-src 'none'; style-src 'unsafe-inline'; sandbox" }] },
    ];
  },
};

export default nextConfig;
