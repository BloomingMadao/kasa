import Image from "next/image"
import Link from "next/link"
import FavoriteButton from "@/app/components/FavoriteButton/FavoriteButton"
import type { Property } from "@/app/lib/types"
import { formatPrice, propertyUrl } from "@/app/lib/utils"

type CardPropertyProps = {
    /** The property, as getProperties() returns it (id, title, cover, location, price_per_night...) */
    property: Property
    /**
     * true for the cards visible without scrolling (the first ones of the page):
     * their photo loads at once instead of waiting (lazy loading), the page shows faster
     */
    eager?: boolean
}

/**
 * Card of a property (mockup "Card propriété": 355 × 552).
 * It takes the width of its container (the page's grid decides): at 355 px, it's the mockup.
 * No "use client": only FavoriteButton needs the browser (click), the rest is rendered on the server.
 */
export default function CardProperty({ property, eager = false }: CardPropertyProps) {
    return (
        // relative: for the link stretched over the whole card, and for the heart.
        // overflow-hidden: the photo follows the 10 px corners.
        // Mouse over the card (not in the mockup): it rises by 4 px with the shadow of the
        // mockups (the one of the messaging block), and its photo zooms in a little.
        // Same thing when its link gets the keyboard focus (has-[a:focus-visible]).
        // hover: only on screens with a mouse (Tailwind v4), so nothing stays stuck on a phone.
        // motion-safe: no movement if the user asked their system to reduce animations
        <article
            className="group relative flex w-full flex-col overflow-hidden rounded-[10px] bg-white transition-[box-shadow,translate] duration-300 ease-out hover:shadow-[0px_4px_14px_3px_#0000000D] has-[a:focus-visible]:shadow-[0px_4px_14px_3px_#0000000D] motion-safe:hover:-translate-y-1 motion-safe:has-[a:focus-visible]:-translate-y-1"
        >
            {/* Photo: always 376 px high (mockups: 355 × 376 on desktop, 358 × 376 on mobile),
                as wide as the card. bg-grey-light: shown if the property has no photo.
                overflow-hidden: the zoomed photo stays inside its 376 px */}
            <div className="relative h-[376px] overflow-hidden bg-grey-light">
                {property.cover && (
                    <Image
                        src={property.cover}
                        // alt="": the title just below already names the property (the link)
                        alt=""
                        fill
                        // Width of the photo on screen, to download the right size:
                        // the whole screen on a phone, 355 px above (to adjust with the grid of the page)
                        sizes="(max-width: 768px) 100vw, 355px"
                        loading={eager ? "eager" : "lazy"}
                        className="object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-105 motion-safe:group-has-[a:focus-visible]:scale-105"
                    />
                )}
            </div>

            {/* Heart: 16 px from the top and right edges (mockup).
                z-10: above the link stretched over the card (after:absolute), so it can be clicked.
                Red or grey: FavoriteButton reads it in FavoritesContext (localStorage) */}
            <FavoriteButton
                propertyId={property.id}
                propertyTitle={property.title}
                className="absolute top-4 right-4 z-10"
            />

            {/* Text: 24 px on the left, right and bottom, 16 px above (mockup).
                min-h-[176px]: the 176 px under the photo of the mockup (552 - 376).
                flex-1 + mt-auto on the price: the price stays at the bottom, even with a 2-line title */}
            <div className="flex min-h-[176px] flex-1 flex-col px-6 pt-4 pb-6">
                {/* The whole card is clickable, but the LINK is the title (like ProjectCard in Abricot):
                    after:absolute after:inset-0 stretches its click area over the whole card.
                    A screen reader just announces "Appartement cosy, link".
                    h2: each card is a section of the page (the h1).
                    text-black: black like the mockup (links are red-main by default, see globals.css).
                    leading-[26px]: 26 px per line (mockup: a 2-line title pushes the location down by 26 px).
                    line-clamp-2: 2 lines max, then "…" (longer titles) */}
                <h2 className="line-clamp-2 text-[18px] leading-[26px] font-medium">
                    <Link href={propertyUrl(property)} className="text-black after:absolute after:inset-0">
                        {property.title}
                    </Link>
                </h2>

                {/* Location: grey-dark, 20 px line, 8 px under the title, 1 line max */}
                {property.location && (
                    <p className="mt-2 truncate leading-5 text-grey-dark">{property.location}</p>
                )}

                {/* Price: "100€" in black (medium), then "par nuit" in grey-dark, 8 px apart (mockup).
                    formatPrice: 1200 → "1 200€", 89.5 → "89,50€" (lib/utils.ts) */}
                <p className="mt-auto flex items-baseline gap-2 leading-5">
                    <span className="font-medium">{formatPrice(property.price_per_night)}</span>
                    <span className="text-grey-dark">par nuit</span>
                </p>
            </div>
        </article>
    )
}