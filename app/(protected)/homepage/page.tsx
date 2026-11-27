import type { Metadata } from "next"
import Image from "next/image"
import Alert from "@/app/components/Alert/Alert"
import CardProperty from "@/app/components/CardProperty/CardProperty"
import { getCurrentUser, getProperties, getUserFavorites } from "@/app/lib/api"
import ImageAccueil from "@/public/image/homepage_propery.jpg"
export const metadata: Metadata = {
    title: "Accueil"
}

// The 3 steps of "Comment ça marche ?" (texts of the mockups).
// "\n" = line break of the mockups (shown thanks to whitespace-pre-line).
// The 1st text has none: in the mockups it just wraps on its own (desktop and mobile)
const STEPS = [
    {
        title: "Recherchez",
        text: "Entrez votre destination, vos dates et laissez Kasa faire le reste",
    },
    {
        title: "Réservez",
        text: "Profitez d’une plateforme sécurisée\net de profils d’hôtes vérifiés.",
    },
    {
        title: "Vivez l’expérience",
        text: "Installez-vous, profitez de votre séjour,\net sentez-vous chez vous, partout.",
    },
]

// async: the page waits for the API (properties, favorites) before it is sent to the browser.
// Meanwhile, Next.js shows app/(protected)/loading.tsx (the Loader)
export default async function Homepage(){
    // The logged-in user (session cookie), to know their favorites
    const user = await getCurrentUser()

    // Promise.all: the 2 requests leave at the same time (not one after the other)
    const [propertiesResponse, favoritesResponse] = await Promise.all([
        getProperties(),
        user ? getUserFavorites(user.id) : null,
    ])

    // Ids of the user's favorites. Set: "is this id in it?" is instant (favoriteIds.has(id)).
    // If the favorites can't be loaded, the hearts are just grey (the page still works)
    const favoriteIds = new Set(
        favoritesResponse?.success ? favoritesResponse.data.map((property) => property.id) : []
    )

    return(
        // <main>: the main content of the page (the (protected) layout has none: each page has its own).
        // max-w-[1147px] px-4: 1115 px of content (desktop mockup) + 16 px on each side,
        // so on a narrower screen the content never touches the edges (mobile mockup: 16 px).
        // mx-auto: centered. Between the blocks and above / under them (Header, Footer):
        // 40 px on desktop, 50 px on mobile (max-lg: = under 1024 px)
        <main className="mx-auto flex w-full max-w-[1147px] flex-col items-center gap-[40px] px-4 pt-[40px] pb-[40px] max-lg:gap-[50px] max-lg:pt-[50px] max-lg:pb-[50px]">
            {/* Title + photo: 40 px apart on desktop AND mobile.
                max-lg:px-2: on mobile they are 8 px narrower on each side than the cards (342 px) */}
            <div className="flex w-full flex-col items-center gap-[40px] max-lg:px-2">
                {/* text-center: the lines of the text stay centered when it takes 2 lines or more */}
                <div className="flex flex-col items-center gap-[8px] text-center">
                    {/* leading-[46px]: 46 px per line (mobile mockup, title on 2 lines).
                        text-balance: the 2 lines get about the same width,
                        "Chez vous, / partout et ailleurs" like the mobile mockup */}
                    <h1 className="leading-[46px] text-balance">Chez vous, partout et ailleurs</h1>
                    <p className="leading-5">Avec Kasa, vivez des séjours uniques dans des hébergements chaleureux, sélectionnés avec soin par nos hôtes.</p>
                </div>

                {/* Photo, 20 px corners. Desktop: 1115 × 458 (aspect-[1115/458]: same shape at any width).
                    Mobile: 342 × 458 (max-lg:h-[458px]).
                    width / height: the real size of the photo file (1920 × 1080), for next/image.
                    object-cover: the photo is cropped to fill the frame (not stretched).
                    sizes: width shown on screen, to download the right size of the photo.
                    loading="eager": the first image of the page, visible at once (no lazy loading) */}
                <Image
                    src={ImageAccueil}
                    width={1920}
                    height={1080}
                    sizes="(max-width: 1023px) 100vw, 1115px"
                    loading="eager"
                    alt="Image de bâtiment"
                    className="aspect-[1115/458] h-auto w-full rounded-[20px] object-cover max-lg:aspect-auto max-lg:h-[458px]"
                />
            </div>

            {/* The properties: an error message if the API fails, a text if there is none */}
            {!propertiesResponse.success ? (
                <Alert message={propertiesResponse.message} className="max-w-[742px]" />
            ) : propertiesResponse.data.length === 0 ? (
                <p>Aucun logement pour le moment.</p>
            ) : (
                // <ul>: a list of cards (screen readers announce "list, 20 items"), 24 px apart (gap-6).
                // Desktop mockup: 3 columns of 355 px, centered.
                // minmax(0, 355px): 355 px max, narrower if the screen is too small.
                // Mobile mockup: 1 column, the whole width (358 px on a 390 px screen).
                // 2 columns from 768 px (md:), 3 from 1024 px (lg:)
                <ul className="grid w-full grid-cols-1 justify-center gap-6 md:grid-cols-[repeat(2,minmax(0,355px))] lg:grid-cols-[repeat(3,minmax(0,355px))]">
                    {propertiesResponse.data.map((property, index) => (
                        <li key={property.id} className="flex">
                            {/* eager: the 3 cards of the 1st row are visible without scrolling */}
                            <CardProperty
                                property={property}
                                isFavorite={favoriteIds.has(property.id)}
                                eager={index < 3}
                            />
                        </li>
                    ))}
                </ul>
            )}

            {/* "Comment ça marche ?": white block, 10 px corners, 40 px inside (top and bottom).
                px-2: 8 px inside on the left and right (mobile mockup: text and blocks 342 px wide) */}
            <section className="flex w-full flex-col items-center rounded-[10px] bg-white px-2 py-10 text-center">
                {/* 24 px semibold, black, 1.4 line height (like the h1 of the mobile login / signin) */}
                <h2 className="text-[24px] leading-[1.4] font-semibold">Comment ça marche&nbsp;?</h2>
                {/* <br>: line break of the desktop mockup, on a large screen only
                    (on mobile the text wraps on its own, like the mockup) */}
                <p className="mt-4 leading-5">
                    Que vous partiez pour un week-end improvisé, des vacances en famille ou un voyage professionnel,{" "}
                    <br className="max-lg:hidden" />
                    Kasa vous aide à trouver un lieu qui vous ressemble.
                </p>

                {/* <ol>: the 3 steps are in order (screen readers announce "list, 3 items").
                    Desktop mockup: 268 × 200 orange-dark blocks, 8 px corners, 18 px apart, centered.
                    Mobile mockup: one under the other, the whole width (342 px), 8 px apart */}
                <ol className="mt-10 flex flex-wrap justify-center gap-[18px] max-lg:w-full max-lg:flex-col max-lg:gap-2">
                    {STEPS.map((step) => (
                        // px-5: text 20 px from the left edge. pt-11: title at the height of the mockups
                        <li key={step.title} className="h-[200px] w-[268px] rounded-[8px] bg-orange-dark px-5 pt-11 text-left text-white max-lg:w-full">
                            <h3 className="text-[18px]">{step.title}</h3>
                            {/* 12 px text, 17 px lines, 16 px under the title.
                                whitespace-pre-line: the "\n" of STEPS become line breaks */}
                            <p className="mt-4 text-[12px] leading-[17px] whitespace-pre-line">{step.text}</p>
                        </li>
                    ))}
                </ol>
            </section>
        </main>
    )
}