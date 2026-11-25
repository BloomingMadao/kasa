import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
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
