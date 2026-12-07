import { defineMain } from "@storybook/nextjs-vite/node"
import tailwindcss from "@tailwindcss/vite"
import svgr from "vite-plugin-svgr"

// ============================================================================
//  STORYBOOK: catalog of the components of Kasa, each one shown alone with its variants
//  (pnpm storybook → http://localhost:6006). Framework @storybook/nextjs-vite: Next.js
//  (next/image, next/link, next/navigation, next/font) works in the stories.
// ============================================================================

export default defineMain({
    // Introduction page, then the stories, next to their component (app/components/Button/Button.stories.tsx)
    stories: ["./Introduction.mdx", "../app/**/*.stories.tsx"],
    addons: [
        // Docs page of each component (autodocs): description, props table, all its stories
        "@storybook/addon-docs",
        // "Accessibility" panel: axe checks each story (contrast, labels, roles…)
        "@storybook/addon-a11y",
        // Runs the stories as tests (Vitest, in a real browser): each story must display
        // without error, its play function must pass, and axe must find no violation.
        // pnpm test-storybook, or the "Run tests" button of the sidebar
        "@storybook/addon-vitest",
    ],
    framework: {
        name: "@storybook/nextjs-vite",
        options: {
            // The icons of /public/Icons are React components (SVGR, below), not images for next/image
            image: { excludeFiles: ["**/public/Icons/*.svg"] },
        },
    },
    // /public served as in the app (logos, images)
    staticDirs: ["../public"],
    // Same Vite plugins as the app needs (next.config.ts is not used by Vite):
    async viteFinal(config) {
        config.plugins = [
            ...(config.plugins ?? []),
            // The icons of /public/Icons as React components, like in next.config.ts
            // (turbopack.rules) and vitest.config.mts. The other .svg stay images (next/image)
            svgr({ include: "**/public/Icons/*.svg", svgrOptions: { exportType: "default", svgo: false } }),
            // Tailwind v4 (in the app: @tailwindcss/turbopack in next.config.ts)
            tailwindcss(),
        ]
        // /public is already served by staticDirs (above). Without its own public folder,
        // Vite no longer warns on each import of a file of /public (the icons, the logos)
        config.publicDir = false
        return config
    },
})
