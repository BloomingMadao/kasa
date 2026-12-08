import Footer from "@/app/components/Footer/Footer"

/**
 * Layout of the login and signin pages: no Header (on purpose: the logo is in the card of the
 * page), but the Footer at the bottom, like the mockups of /login and /signin.
 * The route group "(auth)" doesn't change the URLs: /login, /signin.
 * The fragment <> adds no element: the page and the Footer stay direct children of `<body>`
 * (a flex column, see app/layout.tsx), so the Footer's mt-auto keeps it at the bottom.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
    return (
        <>
            {/* <main>: the main content of the page (the root layout doesn't have one)
                <main> is a flex container: the page (the white card) is its only child, so
                justify-center centers it horizontally and items-center vertically.
                flex-1: fills the height left above the Footer
                px-4 py-10: space around the card. Mobile mockups: 16 px on the left and right,
                at least 40 px above and below (when the card is taller than the screen,
                it doesn't touch the edges) */}
            <main className="flex flex-1 items-center justify-center px-4 py-10">
                {children}
            </main>
            <Footer />
        </>
    )
}
