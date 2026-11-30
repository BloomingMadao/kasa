import Header from "@/app/components/Header/Header"
import Footer from "@/app/components/Footer/Footer"
import { FavoritesProvider } from "@/app/context/FavoritesContext"
import { getCurrentUser } from "@/app/lib/api"

// Layout of the site pages (homepage, about, favorites, messaging, property…):
// Header on top, Footer at the bottom.
// The fragment <> adds no element: Header, page and Footer stay direct children of <body>
// (a flex column, see layout.tsx), so the Footer's mt-auto still keeps it at the bottom.
// FavoritesProvider: the pages (hearts of the cards, "Vos favoris") share the favorites
// of the logged-in user (one list per account in localStorage). It adds no element either.
export default async function ProtectedLayout({ children }: LayoutProps<"/">) {
    // The logged-in user (session cookie), for the localStorage key of their favorites
    const user = await getCurrentUser()

    return (
        <>
            <Header />
            <FavoritesProvider userId={user?.id ?? null}>{children}</FavoritesProvider>
            <Footer />
        </>
    )
}