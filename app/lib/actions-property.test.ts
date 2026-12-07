import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { AuthUser } from "@/app/lib/types"

// Unit tests of createPropertyAction (app/lib/actions.ts): the Server Action of the
// "Ajouter une propriété" form. Without Next.js and without backend: what it calls is
// replaced by fakes (vi.fn) whose answer each test chooses.

const { createProperty, getCurrentUser, redirect, revalidatePath } = vi.hoisted(() => ({
    createProperty: vi.fn(),
    getCurrentUser: vi.fn(),
    // Like the real redirect(): stops the action by throwing an error
    redirect: vi.fn((url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`)
    }),
    revalidatePath: vi.fn(),
}))

vi.mock("next/headers", () => ({ cookies: vi.fn() }))
vi.mock("next/navigation", () => ({ redirect }))
vi.mock("next/cache", () => ({ revalidatePath }))
vi.mock("@/app/lib/api", () => ({
    createProperty,
    getCurrentUser,
    // Also imported by actions.ts, not used here
    login: vi.fn(),
    register: vi.fn(),
    addRating: vi.fn(),
    addFavorite: vi.fn(),
    removeFavorite: vi.fn(),
    TOKEN_COOKIE_NAME: "token",
    USER_COOKIE_NAME: "user",
}))

import { createPropertyAction } from "./actions"

const ACCOUNT: AuthUser = {
    id: 13,
    name: "Léa Propriétaire",
    email: "owner@kasa.fr",
    picture: "http://localhost:8000/uploads/lea.jpg",
    role: "owner",
}

/** A complete, valid form (each test changes what it needs) */
const VALID: Record<string, string | string[]> = {
    title: "Loft lumineux",
    description: "Un loft plein de lumière.",
    postalCode: "75011",
    location: "Ile de France - Paris 11e",
    price: "95,50",
    cover: "/uploads/1-cover.jpg",
    pictures: ["/uploads/2-salon.jpg", "/uploads/3-chambre.webp"],
    hostName: "Léa Propriétaire",
    hostPicture: "http://localhost:8000/uploads/lea.jpg",
    equipments: ["WIFI", "Parking"],
    tags: ["Parc", "Bord de mer", "Parc"],
}

/** The FormData the browser sends (a list = the same name several times) */
function form(changes: Record<string, string | string[] | undefined> = {}) {
    const data = new FormData()
    for (const [name, value] of Object.entries({ ...VALID, ...changes })) {
        if (value === undefined) continue
        for (const item of Array.isArray(value) ? value : [value]) data.append(name, item)
    }
    return data
}

/** What createProperty received */
function sentBody() {
    return createProperty.mock.calls[0][0]
}

beforeEach(() => {
    getCurrentUser.mockResolvedValue(ACCOUNT)
    createProperty.mockResolvedValue({ success: true, data: { id: "ab12cd34", slug: "loft-lumineux" } })
})

afterEach(() => {
    vi.clearAllMocks()
})

describe("createPropertyAction (ajouter une propriété)", () => {
    it("envoie le logement au backend puis ouvre sa page (?added=1 : message de succès)", async () => {
        await expect(createPropertyAction(undefined, form())).rejects.toThrow("NEXT_REDIRECT /property/loft-lumineux?added=1")

        expect(sentBody()).toEqual({
            title: "Loft lumineux",
            description: "Un loft plein de lumière.",
            // The backend has one "location" field: the postal code in brackets
            location: "Ile de France - Paris 11e (75011)",
            // "95,50" (French) → 95.5
            price_per_night: 95.5,
            cover: "/uploads/1-cover.jpg",
            pictures: ["/uploads/2-salon.jpg", "/uploads/3-chambre.webp"],
            equipments: ["WIFI", "Parking"],
            // Without duplicates
            tags: ["Parc", "Bord de mer"],
            // Name and photo of the account left as they were: the account is the host
            host_id: 13,
        })
        // The pages that show the properties are rebuilt (the new one appears on the homepage)
        expect(revalidatePath).toHaveBeenCalledWith("/", "layout")
    })

    it("autre nom d'hôte : host { name, picture } (le backend retrouve ou crée cet hôte)", async () => {
        await expect(
            createPropertyAction(undefined, form({ hostName: "Hôte Invité", hostPicture: "/uploads/4-hote.png" }))
        ).rejects.toThrow("NEXT_REDIRECT")

        expect(sentBody().host).toEqual({ name: "Hôte Invité", picture: "/uploads/4-hote.png" })
        expect(sentBody().host_id).toBeUndefined()
    })

    it("même nom mais photo retirée : un autre hôte, sans photo", async () => {
        await expect(createPropertyAction(undefined, form({ hostPicture: undefined }))).rejects.toThrow("NEXT_REDIRECT")

        expect(sentBody().host).toEqual({ name: "Léa Propriétaire" })
    })

    it("formulaire vide : la liste de tout ce qui manque, rien n'est envoyé", async () => {
        const empty = Object.fromEntries(Object.keys(VALID).map((name) => [name, undefined]))

        const state = await createPropertyAction(undefined, form(empty))

        expect(state?.message).toBe("Le logement n'a pas pu être ajouté")
        expect(state?.errors).toEqual([
            "Le titre est obligatoire",
            "La description est obligatoire",
            "Le code postal doit contenir 5 chiffres",
            "La localisation est obligatoire",
            "Le prix par nuit est obligatoire",
            "Ajoutez une image de couverture",
            "Ajoutez au moins une image du logement",
            "Le nom de l'hôte est obligatoire",
            "Cochez au moins un équipement",
        ])
        expect(createProperty).not.toHaveBeenCalled()
    })

    it("renvoie ce qui a été tapé, pour remplir de nouveau les champs", async () => {
        const state = await createPropertyAction(undefined, form({ title: "  Loft  ", equipments: [] }))

        expect(state?.values).toEqual({
            title: "Loft",
            description: "Un loft plein de lumière.",
            postalCode: "75011",
            location: "Ile de France - Paris 11e",
            price: "95,50",
            hostName: "Léa Propriétaire",
            equipments: [],
        })
    })

    it.each([
        ["7501", "Le code postal doit contenir 5 chiffres"],
        ["75O11", "Le code postal doit contenir 5 chiffres"],
    ])("code postal « %s » refusé", async (postalCode, error) => {
        const state = await createPropertyAction(undefined, form({ postalCode }))
        expect(state?.errors).toEqual([error])
    })

    it.each(["0", "-20", "abc"])("prix « %s » refusé", async (price) => {
        const state = await createPropertyAction(undefined, form({ price }))
        expect(state?.errors).toEqual(["Le prix par nuit doit être un nombre positif"])
    })

    it("refuse une image qui ne vient pas de /api/upload (next/image ne pourrait pas l'afficher)", async () => {
        const state = await createPropertyAction(undefined, form({ cover: "https://exemple.com/photo.jpg" }))
        expect(state?.errors).toEqual(["Une des images n'est pas valide\u00a0: ajoutez-la de nouveau"])

        const host = await createPropertyAction(undefined, form({ hostName: "Autre", hostPicture: "javascript:alert(1)" }))
        expect(host?.errors).toEqual(["Une des images n'est pas valide\u00a0: ajoutez-la de nouveau"])
        expect(createProperty).not.toHaveBeenCalled()
    })

    it("accepte les images gardées par le mock (/api/mock-uploads/…)", async () => {
        await expect(
            createPropertyAction(undefined, form({ cover: "/api/mock-uploads/1796476764777-17f7e4d3.jpg" }))
        ).rejects.toThrow("NEXT_REDIRECT")
    })

    it("limites : 10 images du logement, équipements de la liste, catégories de 30 caractères", async () => {
        const pictures = Array.from({ length: 11 }, (_, index) => `/uploads/${index}.jpg`)
        const state = await createPropertyAction(
            undefined,
            form({ pictures, equipments: ["WIFI", "Jacuzzi"], tags: ["x".repeat(31)] })
        )
        expect(state?.errors).toEqual([
            "Ajoutez 10 images du logement au maximum",
            "Un des équipements n'est pas dans la liste",
            "Une catégorie ne peut pas dépasser 30 caractères",
        ])
    })

    it("pas connecté : message, rien n'est envoyé", async () => {
        getCurrentUser.mockResolvedValue(null)

        const state = await createPropertyAction(undefined, form())

        expect(state?.message).toBe("Connectez-vous pour ajouter un logement")
        expect(createProperty).not.toHaveBeenCalled()
    })

    it("erreur du backend : son message, ce qui a été tapé est gardé", async () => {
        createProperty.mockResolvedValue({ success: false, status: 403, message: "Seuls les propriétaires peuvent ajouter ou modifier un logement" })

        const state = await createPropertyAction(undefined, form())

        expect(state?.message).toBe("Seuls les propriétaires peuvent ajouter ou modifier un logement")
        expect(state?.values.title).toBe("Loft lumineux")
        expect(redirect).not.toHaveBeenCalled()
    })
})
