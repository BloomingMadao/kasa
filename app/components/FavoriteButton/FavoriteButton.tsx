"use client"

import Image from "next/image"
import { useFavorites } from "@/app/context/FavoritesContext"
// The 2 hearts exported from Figma (11 × 10), with their own colors (2 colors each).
// In /public/image (like the logos) and not in /public/Icons: every .svg of /public/Icons
// becomes a one-color React component (SVGR, see next.config.ts), here they stay images
import FavOff from "@/public/image/fav-off.svg"
import FavOn from "@/public/image/fav-on.svg"

type FavoriteButtonProps = {
    /** Id of the property (saved in the favorites) */
    propertyId: string
    /**
     * Title of the property: screen readers announce "Mettre en favori : Appartement cosy"
     * (a page lists many cards: each heart needs its own name)
     */
    propertyTitle: string
    /** Position given by the parent, e.g. "absolute top-4 right-4" */
    className?: string
}

/**
 * Heart of a property (mockup "Property 1" / "Property 11"):
 * 32 px square, 5 px corners (same size as the Button "icône seule").
 * - not a favorite: grey-light background, fav-off.svg (grey-dark heart at 70 %)
 * - favorite: red-main background, fav-on.svg (white outline + white heart at 70 %)
 * The favorites are in FavoritesContext (localStorage): every heart of the same property,
 * and the "Vos favoris" page, change at once.
 * A toggle button: aria-pressed tells screen readers if it is on (true) or off (false).
 */
export default function FavoriteButton({ propertyId, propertyTitle, className = "" }: FavoriteButtonProps) {
    const { isFavorite, toggleFavorite } = useFavorites()
    const favorite = isFavorite(propertyId)

    return (
        <button
            type="button"
            onClick={() => toggleFavorite(propertyId)}
            aria-pressed={favorite}
            aria-label={`Mettre en favori : ${propertyTitle}`}
            className={`favorite ${className}`}
        >
            {/* The 2 hearts are always in the page, only one is shown (hidden = display: none):
                both are already loaded, so the heart changes at once on click.
                alt="": the button already has its name (aria-label).
                loading="eager": a hidden image with lazy loading would only load on the click */}
            <Image src={FavOff} alt="" loading="eager" className={favorite ? "hidden" : ""} />
            <Image src={FavOn} alt="" loading="eager" className={favorite ? "" : "hidden"} />
        </button>
    )
}
