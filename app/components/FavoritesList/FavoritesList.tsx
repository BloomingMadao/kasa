"use client"
import Button from "@/app/components/Button/Button"
import CardProperty from "@/app/components/CardProperty/CardProperty"
import { useFavorites } from "@/app/context/FavoritesContext"
import type { Property } from "@/app/lib/types"

type FavoritesListProps = {
    /** All the properties (from the API): the list keeps the favorite ones */
    properties: Property[]
}

/**
 * Cards of the favorite properties ("Vos favoris" page).
 * "use client": the favorites are in localStorage, which only exists in the browser.
 * When a heart is clicked here, the property leaves the favorites: its card disappears at once.
 */
export default function FavoritesList({ properties }: FavoritesListProps) {
    const { favoriteIds, ready } = useFavorites()

    // On the server and during hydration the favorites aren't read yet:
    // nothing rather than "Aucun favori" shown for a split second
    if (!ready) return null

    // Same order as on the homepage
    const favorites = properties.filter((property) => favoriteIds.includes(property.id))

    // No favorite (not in the mockup): a short text and a link to the properties
    if (favorites.length === 0) {
        return (
            <div className="flex flex-col items-center gap-6 text-center">
                <p className="leading-5">Vous n’avez pas encore de favori.</p>
                <Button href="/homepage">Voir les logements</Button>
            </div>
        )
    }

    return (
        // Mockups: cards of 355 px (minmax: narrower if the screen is too small), 24 px apart,
        // centered: 1 column on mobile, 2 from 768 px (md:), 3 from 1024 px (lg:)
        <ul className="grid w-full grid-cols-[minmax(0,355px)] justify-center gap-6 md:grid-cols-[repeat(2,minmax(0,355px))] lg:grid-cols-[repeat(3,minmax(0,355px))]">
            {favorites.map((property, index) => (
                <li key={property.id} className="flex">
                    {/* eager: the 3 cards of the 1st row are visible without scrolling */}
                    <CardProperty property={property} eager={index < 3} />
                </li>
            ))}
        </ul>
    )
}
