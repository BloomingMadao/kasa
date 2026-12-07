import addonA11y from "@storybook/addon-a11y"
import addonDocs from "@storybook/addon-docs"
import { definePreview } from "@storybook/nextjs-vite"
import { Inter } from "next/font/google"
import { sb } from "storybook/test"
import { MINIMAL_VIEWPORTS } from "storybook/viewport"
import "../app/globals.css"

// The Server Actions ("use server": log in, add a property, favorites…) call the backend
// with the cookies of the session: impossible in Storybook. They are replaced by fake
// functions that do nothing: app/lib/__mocks__/actions.ts (each story can choose their
// answer with mocked()).
sb.mock("../app/lib/actions.ts")

// Same font as the app (app/layout.tsx): Inter, in the CSS variable --font-inter
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

export default definePreview({
    addons: [addonDocs(), addonA11y()],
    // A docs page for every component (props table from the TypeScript types and their JSDoc)
    tags: ["autodocs"],
    parameters: {
        // next/navigation (usePathname, useRouter): the App Router of the app
        nextjs: { appDirectory: true },
        // No controls.matchers (color / date pickers guessed from the name of the prop, in the
        // Storybook template): the colors of Kasa are names of the theme ("red-main"…), chosen
        // in a list, and its dates are texts (e.g. the "date" of ConversationItem: "14:04")

        // Accessibility panel: axe checks every story (WCAG 2.x A and AA rules).
        // "error": a violation makes the story fail when the stories are run as tests
        a11y: { test: "error" },
        layout: "centered",
        // Order of the sidebar: from the smallest components to the whole pages
        options: {
            storySort: { order: ["Introduction", "Design system", "Mise en page", "Logements", "Messagerie", "Formulaires"] },
        },
        // Screen sizes of the mockups (toolbar of Storybook): mobile 390 px, desktop 1440 px
        viewport: {
            options: {
                kasaMobile: { name: "Kasa mobile (maquette)", styles: { width: "390px", height: "844px" }, type: "mobile" },
                kasaDesktop: { name: "Kasa desktop (maquette)", styles: { width: "1440px", height: "900px" }, type: "desktop" },
                ...MINIMAL_VIEWPORTS,
            },
        },
    },
    decorators: [
        // The font of the app around every story (font-sans: Inter, see globals.css)
        (Story) => (
            <div className={`${inter.variable} font-sans`}>
                <Story />
            </div>
        ),
    ],
})
