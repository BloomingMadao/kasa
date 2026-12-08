import type { Metadata } from "next"
import { notFound } from "next/navigation"
import Alert from "@/app/components/Alert/Alert"
import Button from "@/app/components/Button/Button"
import Collapse from "@/app/components/Collapse/Collapse"
import FlashAlert from "@/app/components/FlashAlert/FlashAlert"
import HostCard from "@/app/components/HostCard/HostCard"
import Icon from "@/app/components/Icon/Icon"
import JsonLd from "@/app/components/JsonLd/JsonLd"
import PropertyGallery from "@/app/components/PropertyGallery/PropertyGallery"
import Tag from "@/app/components/Tag/Tag"
import { getCurrentUser, getPropertyBySlug } from "@/app/lib/api"
import { propertyJsonLd } from "@/app/lib/structured-data"
import { formatPrice, galleryPictures } from "@/app/lib/utils"

// URL of the page: /property/<slug>, e.g. /property/appartement-cosy (see propertyUrl in lib/utils.ts)

/** Length of the meta description: search engines show about 155 characters */
const DESCRIPTION_LENGTH = 155

/**
 * Tab title "Kasa | `<title of the property>`" and meta description (start of its description,
 * or its title, location and price when it has none).
 * Unknown slug: notFound(), so the tab shows "Kasa | Page introuvable" (app/not-found.tsx)
 * and not the title of a property.
 * getPropertyBySlug is wrapped in cache() (lib/api.ts): the page asks for the same property
 * right after, without new requests.
 */
export async function generateMetadata({ params }: PageProps<"/property/[slug]">): Promise<Metadata> {
    const { slug } = await params
    const response = await getPropertyBySlug(slug)
    if (!response.success) {
        if (response.status === 404) notFound()
        return { title: "Logement" }
    }

    const property = response.data
    const text = (property.description ?? "").replace(/\s+/g, " ").trim()
    const description = text
        ? text.length > DESCRIPTION_LENGTH
            ? `${text.slice(0, DESCRIPTION_LENGTH - 1).trimEnd()}…`
            : text
        : `${property.title}${property.location ? `, ${property.location}` : ""} : ${formatPrice(property.price_per_night)} par nuit sur Kasa.`
    return { title: property.title, description }
}

/**
 * Page of a property (/property/`<slug>`): gallery, title, location, tags, host card,
 * description and equipments, with its JSON-LD (Product) for search engines.
 * Unknown slug: notFound() (404 page).
 * ?added=1: the property has just been added (createPropertyAction): green message.
 */
export default async function PropertyDetailPage({ params, searchParams }: PageProps<"/property/[slug]">) {
    const { slug } = await params
    const { added } = await searchParams
    const response = await getPropertyBySlug(slug)

    if (!response.success) {
        // No property with this slug: the 404 page (app/not-found.tsx)
        if (response.status === 404) notFound()
        // Other error (backend unreachable…): the message, with the back link
        return (
            <main className="mx-auto flex w-full max-w-[1002px] flex-col gap-6 px-4 py-10">
                <Button href="/homepage" icon="back" variant="secondary">
                    Retour aux annonces
                </Button>
                <Alert message={response.message} />
            </main>
        )
    }

    const property = response.data
    const equipments = property.equipments ?? []
    const tags = property.tags ?? []
    // The logged-in user is the host (e.g. a property they added): no "Contacter l’hôte" (HostCard)
    const user = await getCurrentUser()
    const isHost = user !== null && property.host?.id === user.id

    return (
        // Mockup: 970 px wide on desktop (+ 16 px on each side on small screens).
        // Top: 102 px under the header on desktop, 10 px on mobile.
        // Bottom: 86 px (desktop) / 90 px (mobile) above the footer.
        <main className="mx-auto w-full max-w-[1002px] px-4 pt-2.5 pb-[90px] lg:pt-[102px] lg:pb-[86px]">
            {/* The property described for search engines (schema.org Product + its Offer):
                same data as the page below. Invisible (see app/lib/structured-data.ts) */}
            <JsonLd data={propertyJsonLd(property)} />

            {/* "Retour aux annonces": the Figma button with icon, grey (variant "secondary"),
                as a link (href).
                Desktop: 1 px grey-light line 16 px under it, across the whole width.
                lg:ml-[7px]: in the desktop mockup it is 7 px to the right of the photos
                (aligned with them on mobile) */}
            <div className="lg:border-b lg:border-grey-light lg:pb-4">
                <Button href="/homepage" icon="back" variant="secondary" className="lg:ml-[7px]">
                    Retour aux annonces
                </Button>
            </div>

            {/* Just added (?added=1): green message with a cross, not in the mockup.
                FlashAlert removes ?added=1 from the address: a reload doesn't show it again */}
            {added === "1" && (
                <FlashAlert message="Votre logement a bien été ajouté" param="added" className="mt-2.5 lg:mt-[23px]" />
            )}

            {/* Mobile: photos, details, host, one under the other, 10 px apart.
                Desktop: 2 columns (616 px + 344 px, 10 px apart), 23 px under the line:
                photos then details on the left, host on the right (top of the 1st row) */}
            <div className="mt-2.5 flex flex-col gap-2.5 lg:mt-[23px] lg:grid lg:grid-cols-[616px_344px] lg:items-start lg:gap-x-2.5 lg:gap-y-6">
                {/* galleryPictures: the cover first (a property added with the form only has it in
                    "cover", not in "pictures": see lib/utils.ts) */}
                <PropertyGallery pictures={galleryPictures(property)} title={property.title} />

                {/* Details card: white, 1 px grey-light border, 10 px corners.
                    Text 24 px from the left and right edges, like in Figma (where the border is
                    drawn inside the card): 1 px border + 23 px. Top: the title's text starts
                    32 px under the edge (pt-[25px] with its 32 px line) */}
                <article className="rounded-[10px] border border-grey-light bg-white px-[23px] pt-[25px] pb-[23px]">
                    {/* Inter 24 px medium, black (the h1 of globals.css is red, bold, 32 px) */}
                    <h1 className="text-[24px] leading-8 font-medium text-black">{property.title}</h1>

                    {/* Pin (10 × 13 px) 12 px before the text, Inter 14 px grey-dark */}
                    {property.location && (
                        <p className="mt-4 flex items-center gap-3 leading-5 text-grey-dark">
                            <Icon name="localisation" color="grey-dark" />
                            {property.location}
                        </p>
                    )}

                    {/* Price: not in the mockup (asked by the backlog). Same style as on the cards */}
                    <p className="mt-2 flex items-baseline gap-2 leading-5">
                        <span className="font-medium">{formatPrice(property.price_per_night)}</span>
                        <span className="text-grey-dark">par nuit</span>
                    </p>

                    {property.description && <p className="mt-8 leading-5">{property.description}</p>}

                    {/* Equipments: 3 columns of 100 px (minmax: narrower on very small screens),
                        8 px apart, centered text. Collapse: opens and closes on click (backlog) */}
                    {equipments.length > 0 && (
                        <Collapse title="Équipements" className="mt-10">
                            <ul className="mt-4 grid grid-cols-[repeat(3,minmax(0,100px))] gap-2">
                                {equipments.map((equipment) => (
                                    <li key={equipment} className="flex">
                                        <Tag className="w-full justify-center px-1 text-center whitespace-normal">{equipment}</Tag>
                                    </li>
                                ))}
                            </ul>
                        </Collapse>
                    )}

                    {/* Categories: the width of their text (px-4 of .tag), 18 px apart */}
                    {tags.length > 0 && (
                        <Collapse title="Catégorie" className="mt-10">
                            <ul className="mt-4 flex flex-wrap gap-x-[18px] gap-y-2">
                                {tags.map((tag) => (
                                    <li key={tag}>
                                        <Tag>{tag}</Tag>
                                    </li>
                                ))}
                            </ul>
                        </Collapse>
                    )}
                </article>

                {/* Desktop: right column, 1st row (next to the photos).
                    max-w-[345px] on mobile: in the mobile mockup the card is 345 px wide
                    (13 px narrower than the others) */}
                <HostCard
                    propertyId={property.id}
                    host={property.host}
                    rating={property.rating_avg}
                    isHost={isHost}
                    className="w-full max-w-[345px] lg:col-start-2 lg:row-start-1 lg:max-w-none"
                />
            </div>
        </main>
    )
}
