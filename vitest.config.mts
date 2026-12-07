import { storybookTest } from "@storybook/addon-vitest/vitest-plugin"
import { playwright } from "@vitest/browser-playwright"
import react from "@vitejs/plugin-react"
import path from "node:path"
import svgr from "vite-plugin-svgr"
import { defineConfig } from "vitest/config"

// 2 groups of tests ("projects"), each one run alone with --project:
// - unit: the unit tests (Vitest + React Testing Library), as in the Next.js guide:
//   https://nextjs.org/docs/app/guides/testing/vitest → pnpm test
// - storybook: every story of Storybook run as a test in Chromium (addon Vitest of Storybook):
//   it must display without error, its play function must pass, axe must find no violation
//   → pnpm test-storybook
export default defineConfig({
    test: {
        projects: [
            {
                // The "@/…" imports of tsconfig.json (built into Vite, no plugin needed)
                resolve: { tsconfigPaths: true },
                plugins: [
                    // Like next.config.ts (turbopack.rules): the .svg of /public/Icons become
                    // React components (used by Icon). The other .svg stay image URLs
                    svgr({
                        include: "**/public/Icons/*.svg",
                        svgrOptions: { exportType: "default", svgo: false },
                    }),
                    react(),
                ],
                test: {
                    name: "unit",
                    // jsdom: a browser simulated in Node (document, window, localStorage…)
                    environment: "jsdom",
                    // Run before each test file (see vitest.setup.ts)
                    setupFiles: ["./vitest.setup.ts"],
                    // The test files of the app, and the one of proxy.ts (at the root, like proxy.ts)
                    // (not node_modules or .next)
                    include: ["app/**/*.test.{ts,tsx}", "proxy.test.ts"],
                },
            },
            {
                // No "extends": this project takes the Vite config of Storybook
                // (.storybook/main.ts: Next.js, Tailwind, SVGR), not the plugins of "unit"
                plugins: [storybookTest({ configDir: path.join(import.meta.dirname, ".storybook") })],
                test: {
                    name: "storybook",
                    // A real browser (Chromium, through Playwright), without window
                    browser: {
                        enabled: true,
                        headless: true,
                        provider: playwright({}),
                        instances: [{ browser: "chromium" }],
                    },
                },
            },
        ],
    },
})
