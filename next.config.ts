import type { NextConfig } from "next";

/** Lets next/image show the images served by the backend (URL_API/uploads/…). */
function backendImagePattern() {
  const apiUrl = process.env.URL_API?.trim();
  if (!apiUrl) return [];
  const { protocol, hostname, port } = new URL(apiUrl);
  return [
    {
      protocol: protocol.replace(":", "") as "http" | "https",
      hostname,
      port,
      pathname: "/uploads/**",
    },
  ];
}

/**
 * true when the site uses the real backend and this backend runs on the same computer
 * (URL_API = http://localhost:8000, 127.0.0.1 or [::1]).
 * Next.js refuses to optimize an image served from a local address (protection against SSRF):
 * without this, `pnpm build` + `pnpm start` with the local backend shows the uploaded photos
 * as broken images (400 "url parameter is not allowed").
 */
function isLocalBackend() {
  if (process.env.USE_MOCK?.trim() === "true") return false;
  const apiUrl = process.env.URL_API?.trim();
  if (!apiUrl) return false;
  return ["localhost", "127.0.0.1", "[::1]"].includes(new URL(apiUrl).hostname);
}

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      // Images of the backend's seed (data/properties.json), also used by the mock data
      {
        protocol: "https",
        hostname: "s3-eu-west-1.amazonaws.com",
        pathname: "/course.oc-static.com/projects/front-end-kasa-project/**",
      },
      // Images "uploaded" in mock mode (app/lib/mock-api.ts)
      { protocol: "https", hostname: "picsum.photos", pathname: "/seed/**" },
      // Images uploaded to the backend
      ...backendImagePattern(),
    ],
    // Next 16 refuses by default to optimize an image served from a local address
    // (localhost). Allowed in development, and in production only for a local backend
    // (see isLocalBackend). A backend online (https://…) doesn't need it.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development" || isLocalBackend(),
  },
  // Metadata always in <head> (not streamed at the end of <body>): Lighthouse (DevTools)
  // looks for the meta description there. Without it, the page of a property
  // (generateMetadata) gets SEO 92.
  htmlLimitedBots: /.*/,
  
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      // SVGR: the icons of /public/Icons are imported as React components (inline <svg>),
      // so CSS can change their color and thicken their line on hover (see Icon.tsx).
      // condition.path: only this folder. The other SVGs (logos in /public/image)
      // stay images for next/image.
      "*.svg": {
        condition: { path: /public\/Icons\// },
        loaders: [
          {
            loader: "@svgr/webpack",
            // svgo: false keeps the files exactly as exported from Figma
            // (their ids and masks are needed to draw the outline icons)
            options: { svgo: false },
          },
        ],
        as: "*.js",
      },
    },
  },
};

export default nextConfig;
