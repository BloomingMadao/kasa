import Image from "next/image"
import Logo from "@/public/image/logo-kasa-full.svg"

/** The 3 dots (their position in the row: 0, 1, 2) */
const DOTS = [0, 1, 2]

/**
 * Loading indicator: the Kasa logo, and under it 3 red-main dots that bob up and down one after
 * the other (a wave). Same idea as "Bobbing Dots" (Loading UI), redone in CSS: no extra library.
 * No "use client": a CSS animation needs no JavaScript, so it also works in a Server Component
 * (e.g. loading.tsx).
 */
export default function Loader() {
    return (
        // role="status": screen readers announce the text inside ("Chargement en cours")
        <div role="status" className="flex flex-col items-center gap-6">
            {/* alt="": here the logo is decoration, the hidden text below says what is happening */}
            <Image src={Logo} alt="" loading="eager" />

            {/* aria-hidden: the dots are decoration too */}
            <div aria-hidden="true" className="flex gap-2">
                {DOTS.map((index) => (
                    <span
                        key={index}
                        // 12 px red-main round dot.
                        // animate-bob: the "bob" animation of globals.css (up by its own height, then down, 1 s).
                        // motion-reduce: if the user asked their system for less motion,
                        // the dots fade in and out instead of moving
                        className="size-3 animate-bob rounded-full bg-red-main motion-reduce:animate-pulse"
                        // Each dot 0.15 s behind the previous one: that makes the wave.
                        // Negative delay (- 1 s = one round trip): the 3 dots move from the very start
                        // (with a positive delay, dots 2 and 3 would wait without moving)
                        style={{ animationDelay: `${index * 0.15 - 1}s` }}
                    />
                ))}
            </div>

            {/* sr-only: read by screen readers, invisible on screen */}
            <span className="sr-only">Chargement en cours</span>
        </div>
    )
}
