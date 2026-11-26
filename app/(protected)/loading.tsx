import Loader from "@/app/components/Loader/Loader"

// loading.tsx: Next.js shows it automatically while a page of (protected) is loading
// (e.g. while the page waits for the API), then replaces it with the page.
// It sits in (protected): the Header and the Footer of the layout stay on screen.
export default function Loading() {
    return (
        // flex-1: takes all the free height between the Header and the Footer,
        // and the Loader is centered in it
        <main className="flex flex-1 items-center justify-center p-10">
            <Loader />
        </main>
    )
}
