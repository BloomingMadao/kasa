import { useId } from "react"

type SpinnerProps = {
    /** Width and height in px (16 px by default, like the icons of the buttons) */
    size?: number
    /** Extra classes, e.g. a color: className="text-red-main" */
    className?: string
}

/**
 * Spinning arc whose tail fades out: "Fade Arc" style (Loading UI), redone without a library.
 * SVG has no gradient that follows a circle, so the circle is drawn in 2 halves,
 * each with its own straight gradient:
 * - right half (top → bottom): the tail, from invisible to half visible
 * - left half (bottom → top): from half visible to solid, the "head" at the top
 * animate-spin turns it clockwise: the solid head goes first, the tail fades out behind it.
 * currentColor: the Spinner takes the color of the text around it (e.g. the text of a button).
 * Decorative (aria-hidden): the text next to it says what is happening ("Connexion").
 */
export default function Spinner({ size = 16, className = "" }: SpinnerProps) {
    // The 2 gradients need an id that is unique in the page (several Spinners must not share them).
    // useId gives a unique value, e.g. "_r_1_": only its letters and digits are kept for the SVG id
    const id = useId().replace(/[^a-zA-Z0-9]/g, "")
    const tailId = `fade-arc-tail-${id}`
    const headId = `fade-arc-head-${id}`

    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            // animate-spin: 1 turn per second (Tailwind).
            // motion-reduce: if the user asked their system for less motion, 1 turn every 3 s
            className={`shrink-0 animate-spin motion-reduce:[animation-duration:3s] ${className}`}
        >
            <defs>
                {/* userSpaceOnUse: y1 / y2 are coordinates of the viewBox
                    (top of the circle: y = 3, bottom: y = 21) */}
                <linearGradient id={tailId} gradientUnits="userSpaceOnUse" x1="0" y1="3" x2="0" y2="21">
                    <stop offset="0" stopColor="currentColor" stopOpacity="0" />
                    <stop offset="1" stopColor="currentColor" stopOpacity="0.5" />
                </linearGradient>
                <linearGradient id={headId} gradientUnits="userSpaceOnUse" x1="0" y1="21" x2="0" y2="3">
                    <stop offset="0" stopColor="currentColor" stopOpacity="0.5" />
                    <stop offset="1" stopColor="currentColor" />
                </linearGradient>
            </defs>

            {/* Circle: center 12 / 12, radius 9, 3 px line (2 px when the Spinner is 16 px wide) */}
            {/* Right half: the tail */}
            <path d="M12 3a9 9 0 0 1 0 18" stroke={`url(#${tailId})`} strokeWidth="3" />
            {/* Left half: up to the head */}
            <path d="M12 21a9 9 0 0 1 0-18" stroke={`url(#${headId})`} strokeWidth="3" />
            {/* Round tip of the head */}
            <circle cx="12" cy="3" r="1.5" fill="currentColor" />
        </svg>
    )
}
