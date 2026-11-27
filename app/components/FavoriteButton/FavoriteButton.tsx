"use client"

import { useState, useTransition } from "react"
import Image from "next/image"
import { toggleFavoriteAction } from "@/app/lib/actions"
import Alert from "@/app/components/Alert/Alert"
// The 2 hearts exported from Figma (11 × 10), with their own colors (2 colors each).
// In /public/image (like the logos) and not in /public/Icons: every .svg of /public/Icons
// becomes a one-color React component (SVGR, see next.config.ts), here they stay images
import FavOff from "@/public/image/fav-off.svg"
import FavOn from "@/public/image/fav-on.svg"

type FavoriteButtonProps = {
    // Id of the property (sent to the API)
    propertyId: string
    // Title of the property: screen readers announce "Mettre en favori : Appartement cosy"
    // (a page lists many cards: each heart needs its own name)
    propertyTitle: string
    // Is the property already in the user's favorites (data from the server)
    isFavorite?: boolean
    // Position: "relative" by default, or given by the parent, e.g. "absolute top-4 right-4".
    // (relative or absolute: the error message is placed under the button, from this box)
    className?: string
}

// Heart of a property (mockup "Property 1" / "Property 11"):
// 32 px square, 5 px corners (same size as the Button "icône seule").
// - not a favorite: grey-light background, fav-off.svg (grey-dark heart at 70 %)
// - favorite: red-main background, fav-on.svg (white outline + white heart at 70 %)
// A toggle button: aria-pressed tells screen readers if it is on (true) or off (false).
export default function FavoriteButton({
    propertyId,
    propertyTitle,
    isFavorite = false,
    className = "relative",
}: FavoriteButtonProps) {
    // State shown on screen. It changes AT ONCE on click, before the server answers
    // (the user sees the result straight away), and goes back if the server says no
    const [favorite, setFavorite] = useState(isFavorite)
    // Error message of the API, shown under the button
    const [error, setError] = useState<string>()
    // isPending: true while the Server Action is running
    const [isPending, startTransition] = useTransition()

    function handleClick() {
        // One request at a time: a 2nd click during the request is ignored
        if (isPending) return

        const wasFavorite = favorite
        setFavorite(!wasFavorite)
        setError(undefined)

        startTransition(async () => {
            const result = await toggleFavoriteAction(propertyId, wasFavorite)
            if (result.error) {
                // The API refused (or the network failed): back to the previous state
                setFavorite(wasFavorite)
                setError(result.error)
            }
        })
    }

    return (
        // The error message (absolute) is placed under the button, from this box
        <div className={className}>
            <button
                type="button"
                onClick={handleClick}
                aria-pressed={favorite}
                aria-label={`Mettre en favori : ${propertyTitle}`}
                className="favorite"
            >
                {/* The 2 hearts are always in the page, only one is shown (hidden = display: none):
                    both are already loaded, so the heart changes at once on click.
                    alt="": the button already has its name (aria-label).
                    loading="eager": a hidden image with lazy loading would only load on the click */}
                <Image src={FavOff} alt="" loading="eager" className={favorite ? "hidden" : ""} />
                <Image src={FavOn} alt="" loading="eager" className={favorite ? "" : "hidden"} />
            </button>

            {error && (
                <Alert
                    message={error}
                    onClose={() => setError(undefined)}
                    className="absolute top-full right-0 mt-2 w-60"
                />
            )}
        </div>
    )
}
