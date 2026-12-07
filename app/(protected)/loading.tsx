import Loader from "@/app/components/Loader/Loader"

/**
 * loading.tsx: Next.js shows it automatically while a page of (protected) is loading
 * (e.g. while the page waits for the API), then replaces it with the page.
 * It sits in (protected): the Header and the Footer of the layout stay (the Footer just below the screen).
 */
export default function Loading() {
    return (
        // flex-1: takes all the free height between the Header and the Footer,
        // and the Loader is centered in it.
        // min-h-dvh: at least the height of the screen, so the Footer is already below it while
        // the page loads. Otherwise the page, arriving in its place, pushes the visible Footer down:
        // a layout shift (the CLS of Lighthouse)
        <main className="flex min-h-dvh flex-1 items-center justify-center p-10">
            <Loader />
        </main>
    )
}
