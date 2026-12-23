/** @type {import('next').NextConfig} */

const isDev = process.env.NODE_ENV !== "production";

// Content-Security-Policy tuned to what this site actually loads:
// - next/font self-hosts fonts (same-origin) → font-src 'self'
// - the browser only calls out to the chat Worker (*.workers.dev) → connect-src
// - GitHub avatars are the only remote images → img-src
// - 'unsafe-inline' is required for Next's streaming bootstrap script and the
//   app's inline style attributes; 'unsafe-eval' is added in dev only (HMR).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://avatars.githubusercontent.com https://raw.githubusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.workers.dev",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  // OAuth sign-in for the members area posts to /vip/sign-in, which redirects
  // to the provider; browsers apply form-action to that redirect.
  "form-action 'self' https://github.com https://gitlab.com",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// The BLS Algo Lab is its own Cloudflare Worker (repo bls-algo-lab). It is shown
// at bluelayersystems.com/lab/ by proxying that path here, so the main site's
// DNS and Cloudflare settings stay untouched. Remove the rewrites() below to take it down.
const LAB_ORIGIN = process.env.LAB_ORIGIN ?? "https://lab.bluelayersystems.com";

const nextConfig = {
  reactStrictMode: true,
  // Keeps trailing slashes intact on /lab/ paths: the lab's host redirects
  // /lab/app to /lab/app/, and stripping the slash here would loop.
  skipTrailingSlashRedirect: true,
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
  async rewrites() {
    return [
      { source: "/lab", destination: `${LAB_ORIGIN}/lab/` },
      // (.*) keeps a trailing slash, which the lab's own redirects expect.
      { source: "/lab/:path(.*)", destination: `${LAB_ORIGIN}/lab/:path` },
    ];
  },
  async headers() {
    // Not /lab: the lab sends its own CSP (it needs WebAssembly, which this one blocks).
    return [{ source: "/((?!lab(?:/|$)).*)", headers: securityHeaders }];
  },
};

export default nextConfig;
