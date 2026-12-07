// ============================================================================
//  "AJOUTER UNE PROPRIÉTÉ" FORM: lists and rules shared by the page (browser)
//  and by the server (createPropertyAction, /api/upload).
//  No "use server" / "use client": this file can be imported on both sides.
// ============================================================================

/** The equipments that can be checked (backlog: "Liste prédéfinie d'équipements").
 *  Order of the mockup, read line by line (2 columns): Micro-Ondes | Clic-clac, Douche italienne | Four… */
export const EQUIPMENTS = [
    "Micro-Ondes",
    "Clic-clac",
    "Douche italienne",
    "Four",
    "Frigo",
    "Rangements",
    "WIFI",
    "Lit",
    "Parking",
    "Bouilloire",
    "Sèche Cheveux",
    "SDB",
    "Machine à laver",
    "Toilettes sèches",
    "Cuisine équipée",
    "Cintres",
    "Télévision",
    "Baie vitrée",
    "Chambre Séparée",
    "Hotte",
    "Climatisation",
    "Baignoire",
    "Frigo Américain",
    "Vue Parc",
] as const

/** The categories (tags) offered in the form. The desktop mockup repeats the first 5 three times:
 *  each one is shown once here. The host can add their own ("Ajouter une catégorie personnalisée") */
export const CATEGORIES = [
    "Parc",
    "Night Life",
    "Culture",
    "Nature",
    "Touristique",
    "Vue sur mer",
    "Pour les couples",
    "Famille",
    "Forêt",
] as const

/** Longest category the host can type */
export const MAX_TAG_LENGTH = 30

/** Most "Image du logement" a property can have (backlog: "Limite de taille/fichiers") */
export const MAX_PICTURES = 10

/** Biggest image accepted: 4 MB.
 *  The backend accepts 10 MB, but on Vercel a request can't be bigger than 4.5 MB:
 *  with 4 MB, the same limit works everywhere (local, Render, Vercel) */
export const MAX_IMAGE_SIZE = 4 * 1024 * 1024

/** Image formats accepted: the ones every browser can show.
 *  Not SVG (it can contain code) nor HEIC (iPhone photos: browsers can't show them;
 *  an iPhone turns them into JPEG when the site only accepts these formats) */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]

/** French postal code: 5 digits (Corsica too: 20000, 20200…) */
export const POSTAL_CODE_REGEX = /^\d{5}$/

/**
 * Why this file can't be sent (null: it can). Used by the page AND by /api/upload:
 * the page gives the message at once, the server checks again (the page can be bypassed).
 * \u00a0: non-breaking space inside « » and before "Mo" (French typography)
 *
 * @param file - the chosen file (its name, format and size)
 * @returns the message to show, or null when the file can be sent
 */
export function imageFileError(file: { name: string; type: string; size: number }): string | null {
    if (!IMAGE_TYPES.includes(file.type)) {
        return `«\u00a0${file.name}\u00a0» n’est pas une image acceptée (JPG, PNG, WebP, AVIF ou GIF)`
    }
    if (file.size > MAX_IMAGE_SIZE) {
        return `«\u00a0${file.name}\u00a0» dépasse ${MAX_IMAGE_SIZE / 1024 / 1024}\u00a0Mo`
    }
    return null
}
