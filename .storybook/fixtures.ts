import type { Property } from "@/app/lib/types"

// ============================================================================
//  Data used by the stories: the same as the backend's seed (and the mock),
//  with the photos of the OpenClassrooms project (S3, allowed in next.config.ts).
// ============================================================================

const S3 = "https://s3-eu-west-1.amazonaws.com/course.oc-static.com/projects/front-end-kasa-project"

/** URL of a photo of the project: s3("accommodation-20-1.jpg") */
export const s3 = (file: string) => `${S3}/${file}`

/** A host (owner of a property) */
export const HOST = { id: 1, name: "Nathalie Jean", picture: s3("profile-picture-12.jpg") }

/** 3 properties, as GET /api/properties returns them */
export const PROPERTIES: Property[] = [
    {
        id: "c67ab8a7",
        slug: "appartement-cosy",
        title: "Appartement cosy",
        cover: s3("accommodation-20-1.jpg"),
        location: "Ile de France - Paris 17e",
        price_per_night: 182,
        rating_avg: 5,
        ratings_count: 3,
        host: HOST,
    },
    {
        id: "b9123946",
        slug: "magnifique-appartement-proche-canal-saint-martin",
        title: "Magnifique appartement proche Canal Saint Martin",
        cover: s3("accommodation-1-1.jpg"),
        location: "Ile de France - Paris 10e",
        price_per_night: 269,
        rating_avg: 4,
        ratings_count: 2,
    },
    {
        id: "46d188c5",
        slug: "studio-de-charme-buttes-chaumont",
        title: "Studio de charme - Buttes Chaumont",
        cover: s3("accommodation-2-1.jpg"),
        location: "Ile de France - Paris 20e",
        price_per_night: 46,
        rating_avg: 4,
        ratings_count: 1,
    },
]

/** The photos of the gallery of "Appartement cosy" */
export const PICTURES = [1, 2, 3, 4, 5].map((index) => s3(`accommodation-20-${index}.jpg`))

/** Key of the favorites of the user 12 in localStorage (see FavoritesContext) */
export const FAVORITES_KEY = "kasa-favorites-12"
