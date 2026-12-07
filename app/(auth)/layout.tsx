/**
 * Layout of the login and signin pages: no Header/Footer (they are in (protected)/layout.tsx).
 * The route group "(auth)" doesn't change the URLs: /login, /signin.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
    return (
        // <main>: the main content of the page (the root layout doesn't have one)
        // <main> is a flex container: the page (the white card) is its only child, so
        // justify-center centers it horizontally and items-center vertically.
        // flex-1: fills the whole height of the screen (body is a min-h-dvh column)
        // px-4 py-10: space around the card. Mobile mockups: 16 px on the left and right,
        // at least 40 px above and below (when the card is taller than the screen,
        // it doesn't touch the edges)
        <main className="flex flex-1 items-center justify-center px-4 py-10">
            {children}
        </main>
    )
}
