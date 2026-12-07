import type { Metadata } from "next"
import Alert from "@/app/components/Alert/Alert"
import FavoritesList from "@/app/components/FavoritesList/FavoritesList"
import { getProperties } from "@/app/lib/api"

export const metadata: Metadata = {
    title: "Vos favoris"
}

/**
 * "Vos favoris" page: the cards of the properties whose heart is red.
 * The server sends all the properties, FavoritesList (in the browser) keeps the favorite ones
 * (their ids are in localStorage, see app/context/FavoritesContext.tsx).
 */
export default async function FavoritesPage() {
    const response = await getProperties()

    return (
        // Mockups: title 71 px under the header on desktop, 40 px on mobile,
        // cards 72 px under the text on desktop, 40 px on mobile, 40 px above the footer
        <main className="mx-auto flex w-full max-w-[1147px] flex-col items-center gap-[72px] px-4 pt-[71px] pb-10 max-lg:gap-10 max-lg:pt-10">
            {/* Text 7 px under the title (15 px on mobile).
                max-lg:px-2: on mobile the text is 342 px wide (like the homepage): it wraps
                after "avez" and "votre", like the mobile mockup */}
            <div className="flex flex-col items-center gap-[7px] text-center max-lg:gap-[15px] max-lg:px-2">
                {/* h1 of globals.css: red-main, bold, 32 px */}
                <h1 className="leading-[46px]">Vos favoris</h1>
                {/* <br>: line break of the desktop mockup, on a large screen only.
                    &nbsp; before "?": the "?" never goes alone to the next line */}
                <p className="leading-5">
                    Retrouvez ici tous les logements que vous avez aimés.{" "}
                    <br className="max-lg:hidden" />
                    Prêts à réserver&nbsp;? Un simple clic et votre prochain séjour est en route.
                </p>
            </div>

            {response.success ? (
                <FavoritesList properties={response.data} />
            ) : (
                <Alert message={response.message} className="max-w-[742px]" />
            )}
        </main>
    )
}
