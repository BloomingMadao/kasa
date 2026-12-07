/**
 * ============================================================================
 *  STRUCTURED DATA (schema.org, JSON-LD) — step 7
 * ============================================================================
 *  What search engines read to understand a page, beyond its text:
 *  "this site is the organization Kasa", "this page offers a stay at 100 € a night"…
 *  Shown by `<JsonLd>` (app/components/JsonLd/JsonLd.tsx), invisible on screen.
 *  Vocabulary: https://schema.org — Test: Google "Rich Results Test" (rich results).
 *  Google's rule: only describe what is VISIBLE on the page.
 * ============================================================================
 */

import { SITE_URL } from "./site";
import type { PropertyDetail } from "./types";
import { propertyUrl } from "./utils";

/**
 * Page "À propos": Kasa as an Organization. Google reads it on the home page or on the page
 * that describes the organization: here "À propos" (the home page needs an account).
 * description: the first sentence of the page (only what the page shows).
 *
 * @returns the JSON-LD object (schema.org Organization)
 */
export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Kasa",
    url: SITE_URL,
    // A file of /public: its address doesn't change between builds (unlike an import)
    logo: `${SITE_URL}/image/logo-kasa-full.svg`,
    description: "Chez Kasa, nous croyons que chaque voyage mérite un lieu unique où se sentir bien.",
  };
}

/**
 * Page of a property: a Product (schema.org: "any offered product or service",
 * e.g. "the rental of a car") whose Offer is the price of a night.
 * Only what the page shows: title, description, photos, price, host, rating, equipments.
 *
 * @param property - the property shown by the page
 * @returns the JSON-LD object (schema.org Product with its Offer, and its rating if any)
 */
export function propertyJsonLd(property: PropertyDetail) {
  const url = `${SITE_URL}${propertyUrl(property)}`;
  // The photos of the gallery, or at least the cover
  const images = property.pictures?.length ? property.pictures : property.cover ? [property.cover] : [];
  const ratingsCount = property.ratings_count ?? 0;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: property.title,
    url,
    ...(property.description && { description: property.description }),
    ...(images.length > 0 && { image: images }),
    offers: {
      "@type": "Offer",
      url,
      price: property.price_per_night,
      priceCurrency: "EUR",
      // The price is for one night
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: property.price_per_night,
        priceCurrency: "EUR",
        unitText: "nuit",
      },
      // Who offers the stay: the host (shown in the host card)
      ...(property.host && { seller: { "@type": "Person", name: property.host.name } }),
      // Where: the location shown under the title (e.g. "Ile de France - Paris 17e")
      ...(property.location && { availableAtOrFrom: { "@type": "Place", address: property.location } }),
    },
    // Google refuses a rating without votes: only when the property has been rated
    ...(ratingsCount > 0 &&
      property.rating_avg !== undefined && {
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: property.rating_avg,
          ratingCount: ratingsCount,
          bestRating: 5,
          worstRating: 1,
        },
      }),
    // The equipments of the page ("Wi-fi", "Cuisine équipée"…)
    ...(property.equipments?.length && {
      additionalProperty: property.equipments.map((equipment) => ({
        "@type": "PropertyValue",
        name: equipment,
        value: true,
      })),
    }),
  };
}
