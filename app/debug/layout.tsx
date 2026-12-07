import { notFound } from "next/navigation"

/**
 * /debug is a sandbox to try the components while developing: it is not a page of the site.
 * In production (`pnpm build`, Vercel), it answers like an unknown address (404 page),
 * so the online site doesn't show it. `pnpm dev`: the page works as before.
 */
export default function DebugLayout({ children }: LayoutProps<"/debug">) {
    if (process.env.NODE_ENV === "production") notFound()
    return children
}
