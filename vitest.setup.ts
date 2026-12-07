import { createElement, type ImgHTMLAttributes } from "react"
import { afterEach, vi } from "vitest"
import { cleanup } from "@testing-library/react"
// Adds the DOM matchers to expect: toBeInTheDocument(), toHaveAttribute()…
import "@testing-library/jest-dom/vitest"

// After each test: removes what was rendered, and empties localStorage,
// so every test starts from a blank page (no favorite left by the previous test).
// (The tests of the server code run in Node.js, "@vitest-environment node": no localStorage there)
afterEach(() => {
    cleanup()
    if (typeof localStorage !== "undefined") localStorage.clear()
})

// next/image needs the Next.js server to optimize the images: in the tests it is
// replaced by a plain <img> (same src, alt and classes, the other props are ignored)
vi.mock("next/image", () => ({
    default: ({ src, alt, className, ...rest }: ImgHTMLAttributes<HTMLImageElement> & { src: string | { src: string } }) =>
        createElement("img", {
            src: typeof src === "string" ? src : src.src,
            alt,
            className,
            "aria-hidden": rest["aria-hidden"],
        }),
}))
