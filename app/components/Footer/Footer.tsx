import Image from "next/image";
import Logo_picto from "@/public/image/logo-kasa-picto.svg"
/** Footer of every page: picto of the logo and copyright (mockup). */
export default function Footer(){

    const currentYear : string = new Date().getFullYear().toString()

    return(
        // Mockup: 70 px high, white, 1 px grey-light line on top only,
        // 40 px left and right (px-10), 8 px above and below the logo
        // (above: the 1 px line + pt-[7px], as in Figma where the line is inside the 8 px).
        // Text: Inter 12 px medium (500), grey-dark.
        // mt-auto: takes all the free space above it, so the footer stays at the bottom of the page
        // (body is a flex column at least as tall as the screen, see layout.tsx)
        <footer className="mt-auto flex items-center justify-between border-t border-grey-light bg-white px-10 pt-[7px] pb-2 text-[12px] font-[500] text-grey-dark">
            {/* alt="": decorative. The text next to it already says "Kasa": with alt="Kasa",
                a screen reader would read "Kasa" twice (Wave: "Redundant alternative text") */}
            <Image
                src={Logo_picto}
                alt=""
            />
            {/* lang="en": the text is in English, screen readers read it with an English voice */}
            <p lang="en">© {currentYear} Kasa. All rights reserved</p>
        </footer>
    )
}