"use client"
import { useState, type KeyboardEvent } from "react"
import Image from "next/image"
import Icon from "@/app/components/Icon/Icon"

type PropertyGalleryProps = {
    /** URLs of the photos, the first one is shown big */
    pictures: string[]
    /** title of the property, for the alt text of the photos */
    title: string
}

/** Mockup: 4 small photos next to (desktop) or under (mobile) the big one */
const THUMBNAIL_COUNT = 4

/**
 * Arrows of the carousel (not in the mockup): 32 px white circle, black arrow.
 * Only shown when there are at least 2 photos (backlog).
 */
const ARROW_CLASSES =
    "absolute top-1/2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/80 text-black shadow-sm transition-colors hover:bg-white"

/**
 * Photos of the property: the big photo is a carousel (arrows, keyboard, loop),
 * the small photos show the next ones and open them on click.
 */
export default function PropertyGallery({ pictures, title }: PropertyGalleryProps) {
    // Index of the photo shown in the big frame
    const [current, setCurrent] = useState(0)
    const count = pictures.length

    if (count === 0) {
        return <div className="h-[422px] rounded-[10px] bg-grey-light lg:h-[358px]" />
    }

    // Loop (backlog): after the last photo comes the first one, before the first the last one.
    // (index + count) % count: -1 becomes count - 1, count becomes 0
    function goTo(index: number) {
        setCurrent((index + count) % count)
    }

    // Small photos: the next ones after the big photo (at most 4), in a loop too.
    // At rest, the big photo is the 1st and the small ones the 2nd to 5th, like the mockup.
    const thumbnails = Array.from({ length: Math.min(THUMBNAIL_COUNT, count - 1) }, (_, i) => (current + 1 + i) % count)

    // Keyboard (backlog): ← and → change the photo when the carousel has the focus
    function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.key === "ArrowLeft") {
            event.preventDefault()
            goTo(current - 1)
        } else if (event.key === "ArrowRight") {
            event.preventDefault()
            goTo(current + 1)
        }
    }

    const hasSeveral = count > 1

    return (
        // Mobile: big photo 422 px high on the full width, then 4 small photos (8 px apart) 109 px high.
        // Desktop: big photo 303 px wide, then 2 columns × 2 rows of small photos (174 px high),
        // 10 px between all of them: 358 px high in all.
        <div className="grid grid-cols-4 gap-x-2 gap-y-2.5 lg:grid-cols-[303px_1fr_1fr] lg:grid-rows-[174px_174px] lg:gap-2.5">
            {/* role="region" + aria-roledescription: read as "carrousel, Photos de …".
                tabIndex={0}: the carousel can get the focus, so ← → work */}
            <div
                role="region"
                aria-roledescription="carrousel"
                aria-label={`Photos de ${title}`}
                tabIndex={hasSeveral ? 0 : undefined}
                onKeyDown={hasSeveral ? handleKeyDown : undefined}
                className={`relative col-span-4 h-[422px] overflow-hidden rounded-[10px] bg-grey-light lg:row-span-2 lg:h-auto ${hasSeveral ? "lg:col-span-1" : "lg:col-span-3"}`}
            >
                {/* All the photos are stacked: only the current one is visible (opacity),
                    the change is a fade of 500 ms (backlog: smooth and discreet animation).
                    object-cover: the photo fills the frame, centered and cropped (backlog: fixed height).
                    aria-hidden: screen readers only read the visible photo */}
                {pictures.map((picture, index) => (
                    <Image
                        key={`${picture}-${index}`}
                        src={picture}
                        alt={`${title}, photo ${index + 1} sur ${count}`}
                        fill
                        sizes="(max-width: 1023px) 100vw, 303px"
                        loading={index === 0 ? "eager" : "lazy"}
                        aria-hidden={index !== current}
                        className={`object-cover transition-opacity duration-500 ease-out motion-reduce:transition-none ${index === current ? "opacity-100" : "opacity-0"}`}
                    />
                ))}

                {/* No arrows with a single photo (backlog) */}
                {hasSeveral && (
                    <>
                        {/* The chevron points down: turned a quarter to point left or right */}
                        <button type="button" onClick={() => goTo(current - 1)} aria-label="Photo précédente" className={`${ARROW_CLASSES} left-3`}>
                            <span className="flex rotate-90">
                                <Icon name="chevron" color="current" />
                            </span>
                        </button>
                        <button type="button" onClick={() => goTo(current + 1)} aria-label="Photo suivante" className={`${ARROW_CLASSES} right-3`}>
                            <span className="flex -rotate-90">
                                <Icon name="chevron" color="current" />
                            </span>
                        </button>
                        {/* Read by screen readers after each change (aria-live), invisible on screen */}
                        <p aria-live="polite" className="sr-only">
                            Photo {current + 1} sur {count}
                        </p>
                    </>
                )}
            </div>

            {/* Small photos: buttons (they change the big photo). alt="": the aria-label says it all */}
            {thumbnails.map((index) => (
                <button
                    key={index}
                    type="button"
                    onClick={() => goTo(index)}
                    aria-label={`Afficher la photo ${index + 1} sur ${count}`}
                    className="relative h-[109px] cursor-pointer overflow-hidden rounded-[10px] bg-grey-light lg:h-auto"
                >
                    <Image src={pictures[index]} alt="" fill sizes="(max-width: 1023px) 25vw, 147px" className="object-cover" />
                </button>
            ))}
        </div>
    )
}
