import Header from "@/app/components/Header/Header"
import Footer from "@/app/components/Footer/Footer"
import { FavoritesProvider } from "@/app/context/FavoritesContext"
import { accountStorageId, getCurrentUser } from "@/app/lib/api"

/**
 * Layout of the site pages (homepage, about, favorites, messaging, property…):
 * Header on top, Footer at the bottom.
 * "(protected)": they all need an account, except /about (public, see proxy.ts).
 * The fragment <> adds no element: Header, page and Footer stay direct children of `<body>`
 * (a flex column, see layout.tsx), so the Footer's mt-auto still keeps it at the bottom.
 * FavoritesProvider: the pages (hearts of the cards, "Vos favoris") share the favorites
 * of the logged-in user (one list per account in localStorage). It adds no element either.
 */
export default async function ProtectedLayout({ children }: LayoutProps<"/">) {
    // The logged-in user (session cookie): for the localStorage key of their favorites,
    // and for the Header ("Se connecter" or "Se déconnecter"). null on /about without an account
    const user = await getCurrentUser()

    return (
        <>
            <Header loggedIn={user !== null} />
            {/* accountStorageId: a hash of the email, not the id (see app/lib/api.ts) */}
            <FavoritesProvider userId={user ? accountStorageId(user) : null}>{children}</FavoritesProvider>
            <Footer />
        </>
    )
}