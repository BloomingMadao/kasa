import { describe, expect, it } from "vitest"
import { SITE_URL } from "./site"
import { organizationJsonLd, propertyJsonLd } from "./structured-data"
import type { PropertyDetail } from "./types"

// Unit tests of the structured data (schema.org, JSON-LD) of step 7

const PROPERTY: PropertyDetail = {
    id: "c67ab8a7",
    slug: "appartement-cosy",
    title: "Appartement cosy",
    description: "Votre maison loin de chez vous.",
    cover: "https://img.test/cover.jpg",
    pictures: ["https://img.test/1.jpg", "https://img.test/2.jpg"],
    location: "Ile de France - Paris 17e",
    price_per_night: 100,
    rating_avg: 4.5,
    ratings_count: 12,
    host: { name: "Nathalie Jean", picture: null },
    equipments: ["Wi-fi", "Cuisine équipée"],
    tags: ["Batignolles"],
}

describe("organizationJsonLd (page À propos)", () => {
    it("décrit Kasa : nom, adresse du site, logo, et la phrase de la page À propos", () => {
        expect(organizationJsonLd()).toEqual({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "Kasa",
            url: SITE_URL,
            logo: `${SITE_URL}/image/logo-kasa-full.svg`,
            description: "Chez Kasa, nous croyons que chaque voyage mérite un lieu unique où se sentir bien.",
        })
    })
})

describe("propertyJsonLd (page d'un logement)", () => {
    it("un Product avec le titre, la description, les photos et l'URL lisible de la page", () => {
        expect(propertyJsonLd(PROPERTY)).toMatchObject({
            "@context": "https://schema.org",
            "@type": "Product",
            name: "Appartement cosy",
            description: "Votre maison loin de chez vous.",
            image: ["https://img.test/1.jpg", "https://img.test/2.jpg"],
            url: `${SITE_URL}/property/appartement-cosy`,
        })
    })

    it("son offre : le prix d'une nuit en euros, l'hôte qui la propose, le lieu", () => {
        expect(propertyJsonLd(PROPERTY).offers).toEqual({
            "@type": "Offer",
            url: `${SITE_URL}/property/appartement-cosy`,
            price: 100,
            priceCurrency: "EUR",
            priceSpecification: { "@type": "UnitPriceSpecification", price: 100, priceCurrency: "EUR", unitText: "nuit" },
            seller: { "@type": "Person", name: "Nathalie Jean" },
            availableAtOrFrom: { "@type": "Place", address: "Ile de France - Paris 17e" },
        })
    })

    it("la note moyenne, avec le nombre de votes", () => {
        expect(propertyJsonLd(PROPERTY).aggregateRating).toEqual({
            "@type": "AggregateRating",
            ratingValue: 4.5,
            ratingCount: 12,
            bestRating: 5,
            worstRating: 1,
        })
    })

    it("pas encore noté (0 vote) : pas de note (Google refuse une note sans vote)", () => {
        expect(propertyJsonLd({ ...PROPERTY, ratings_count: 0 })).not.toHaveProperty("aggregateRating")
        expect(propertyJsonLd({ ...PROPERTY, ratings_count: undefined })).not.toHaveProperty("aggregateRating")
    })

    it("les équipements de la page", () => {
        expect(propertyJsonLd(PROPERTY).additionalProperty).toEqual([
            { "@type": "PropertyValue", name: "Wi-fi", value: true },
            { "@type": "PropertyValue", name: "Cuisine équipée", value: true },
        ])
    })

    it("sans galerie : la photo de couverture ; sans photo du tout : pas d'image", () => {
        expect(propertyJsonLd({ ...PROPERTY, pictures: [] }).image).toEqual(["https://img.test/cover.jpg"])
        expect(propertyJsonLd({ ...PROPERTY, pictures: [], cover: null })).not.toHaveProperty("image")
    })

    it("ce que la page ne montre pas n'est pas décrit (description, hôte, lieu, équipements absents)", () => {
        const data = propertyJsonLd({
            ...PROPERTY,
            description: null,
            host: undefined,
            location: null,
            equipments: [],
        })

        expect(data).not.toHaveProperty("description")
        expect(data).not.toHaveProperty("additionalProperty")
        expect(data.offers).not.toHaveProperty("seller")
        expect(data.offers).not.toHaveProperty("availableAtOrFrom")
    })
})
