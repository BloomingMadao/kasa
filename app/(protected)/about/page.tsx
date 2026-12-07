import type { Metadata } from "next"
import Image from "next/image"
// Static import: Next.js reads the real size of the photos itself (no width / height to write)
import ImageAboutTop from "@/public/image/about_property_1.png"
import ImageAboutBottom from "@/public/image/about_property_2.png"
import JsonLd from "@/app/components/JsonLd/JsonLd"
import { organizationJsonLd } from "@/app/lib/structured-data"

export const metadata: Metadata = {
    title: "À propos"
}

/** The 3 points of "Notre mission est simple :" (texts of the mockup) */
const MISSIONS = [
    "Offrir une plateforme fiable et simple d’utilisation",
    "Proposer des hébergements variés et de qualité",
    "Favoriser des échanges humains et chaleureux entre hôtes et voyageurs",
]

/** Page /about ("À propos", public): banner, mission of Kasa and its 3 points (mockup). */
export default function About(){
    return(
        // Same frame as the homepage: 1115 px of content (max-w-[1147px] = 1115 + 2 × 16 px of px-4),
        // centered, 40 px under the Header.
        // Desktop mockup: 40 px between the blocks and above the Footer.
        // Mobile mockup (max-lg: = under 1024 px): 50 px between the blocks, 120 px above the Footer
        <main className="mx-auto flex w-full max-w-[1147px] flex-col items-center gap-[40px] px-4 pt-[40px] pb-[40px] max-lg:gap-[50px] max-lg:pb-[120px]">
            {/* Kasa described for search engines (schema.org Organization), on the public page
                that presents it. Invisible: a <script> takes no place (not even a gap of this flex) */}
            <JsonLd data={organizationJsonLd()} />

            {/* Title + texts + photo: 40 px between the texts and the photo (both mockups).
                max-lg:px-2: on mobile they are 8 px narrower on each side (342 px, like the homepage) */}
            <div className="flex w-full flex-col items-center gap-[40px] max-lg:px-2">
                {/* Title then texts 8 px under it (like the homepage). text-center: lines centered */}
                <div className="flex flex-col items-center gap-[8px] text-center">
                    <h1 className="leading-[46px]">À propos</h1>
                    {/* 20 px between the 2 paragraphs, 20 px lines (mockup) */}
                    <div className="flex flex-col gap-5 leading-5">
                        <p>Chez Kasa, nous croyons que chaque voyage mérite un lieu unique où se sentir bien.</p>
                        {/* <br>: line break of the mockup, on a large screen only.
                            Space before it: without the <br> (phone), "hôtes" and "passionnés" stay apart */}
                        <p>Depuis notre création, nous mettons en relation des voyageurs en quête d’authenticité avec des hôtes{" "}<br className="max-lg:hidden" />passionnés qui aiment partager leur région et leurs bonnes adresses.</p>
                    </div>
                </div>

                {/* Photo: 1115 × 458, 20 px corners (like the photo of the homepage).
                    aspect-[1115/458] + object-cover: the shape of the mockup at any width, the photo is cropped.
                    sizes: width shown on screen, to download the right size.
                    loading="eager": the first image of the page, visible at once */}
                <Image
                    src={ImageAboutTop}
                    sizes="(max-width: 1023px) 100vw, 1115px"
                    loading="eager"
                    alt="Cabane dans les bois"
                    className="aspect-[1115/458] h-auto w-full rounded-[20px] object-cover max-lg:aspect-auto max-lg:h-[458px]"
                />
            </div>

            {/* Desktop mockup: text on the left, photo (494 × 458) on the right, 24 px apart.
                items-center: the text is centered in height next to the photo.
                Mobile mockup: one column, in this order: title + list, photo, red text, 16 px apart */}
            <section className="flex w-full items-center gap-6 max-lg:flex-col max-lg:items-stretch max-lg:gap-4">
                {/* flex-1 min-w-0: the text takes the rest of the width (1115 - 494 - 24 = 597 px).
                    max-lg:contents: on mobile this box disappears (its children become children of the
                    <section>), so the photo can go between the list and the red text (order-…) */}
                <div className="min-w-0 flex-1 max-lg:contents">
                    <div className="max-lg:order-1">
                        {/* 18 px bold, red-main, 26 px line (like the title of a card) */}
                        <h2 className="text-[18px] leading-[26px] font-bold text-red-main">Notre mission est simple&nbsp;:</h2>

                        {/* <ol> + list-decimal: a real numbered list ("1.", "2.", "3." drawn by the browser).
                            pl-5: room on the left for the numbers. 20 px lines, 20 px between the points */}
                        <ol className="mt-4 flex list-decimal flex-col gap-5 pl-5 leading-5">
                            {MISSIONS.map((mission) => (
                                <li key={mission}>{mission}</li>
                            ))}
                        </ol>
                    </div>

                    {/* 18 px regular, red-main, 26 px lines, 16 px under the list (desktop).
                        Regular and not medium: the lines of the mobile mockup only fit with this width.
                        Mobile: after the photo (order-3), the 16 px come from the gap of the <section> */}
                    <p className="mt-4 text-[18px] leading-[26px] text-red-main max-lg:order-3 max-lg:mt-0">
                        Que vous cherchiez un appartement cosy en centre-ville, une maison en bord de mer ou un
                        chalet à la montagne, Kasa vous accompagne pour que chaque séjour devienne un souvenir inoubliable.
                    </p>
                </div>

                {/* Photo: 494 × 458, 20 px corners, cropped to fill (object-cover).
                    shrink-0: keeps its 494 px, the text column gives way.
                    Mobile: the whole width (358 px), between the list and the red text (order-2).
                    loading="eager": on a large screen it is visible without scrolling too */}
                <Image
                    src={ImageAboutBottom}
                    sizes="(max-width: 1023px) 100vw, 494px"
                    loading="eager"
                    alt="Maison au crépuscule"
                    className="h-[458px] w-[494px] shrink-0 rounded-[20px] object-cover max-lg:order-2 max-lg:w-full"
                />
            </section>
        </main>
    )
}