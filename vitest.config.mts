import { defineConfig } from "vitest/config"
import react from "@vitejs/plugin-react"
import svgr from "vite-plugin-svgr"

// Unit tests (Vitest + React Testing Library), as in the Next.js guide:
// https://nextjs.org/docs/app/guides/testing/vitest
export default defineConfig({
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
        // jsdom: a browser simulated in Node (document, window, localStorage…)
        environment: "jsdom",
        // Run before each test file (see vitest.setup.ts)
        setupFiles: ["./vitest.setup.ts"],
        // The test files of the app, and the one of proxy.ts (at the root, like proxy.ts)
        // (not node_modules or .next)
        include: ["app/**/*.test.{ts,tsx}", "proxy.test.ts"],
    },
})
