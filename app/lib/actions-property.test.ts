import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { AuthUser } from "@/app/lib/types"

// Unit tests of createPropertyAction (app/lib/actions.ts): the Server Action of the
// "Ajouter une propriété" form. Without Next.js and without backend: what it calls is
// replaced by fakes (vi.fn) whose answer each test chooses.

const { createProperty, ensureSessionAccount, getCurrentUser, updateUser, cookieStore, redirect, revalidatePath } = vi.hoisted(() => ({
    createProperty: vi.fn(),
    ensureSessionAccount: vi.fn(),
    getCurrentUser: vi.fn(),
    updateUser: vi.fn(),
    // The cookies of the session (next/headers): the token, and what the action saves
    cookieStore: {
        get: vi.fn((name: string) => (name === "token" ? { value: "jwt-de-lea" } : undefined)),
        set: vi.fn(),
    },
    // Like the real redirect(): stops the action by throwing an error
    redirect: vi.fn((url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`)
    }),
    revalidatePath: vi.fn(),
}))

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }))
vi.mock("next/navigation", () => ({ redirect }))
vi.mock("next/cache", () => ({ revalidatePath }))
vi.mock("@/app/lib/api", () => ({
    createProperty,
    ensureSessionAccount,
    getCurrentUser,
    updateUser,
    // Also imported by actions.ts, not used here
    login: vi.fn(),
    register: vi.fn(),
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
    // The account of the session still exists in the backend
    ensureSessionAccount.mockResolvedValue(null)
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

    it("même nom, nouvelle photo : le compte reste l'hôte, la photo devient celle du compte", async () => {
        updateUser.mockResolvedValue({
            success: true,
            // The backend answers without the email
            data: { id: 13, name: "Léa Propriétaire", picture: "http://localhost:8000/uploads/5-lea.png", role: "owner" },
        })

        await expect(
            createPropertyAction(undefined, form({ hostPicture: "/uploads/5-lea.png" }))
        ).rejects.toThrow("NEXT_REDIRECT")

        // PATCH /api/users/13 with the new photo, THEN the property with the account as host
        expect(updateUser).toHaveBeenCalledWith(13, { picture: "/uploads/5-lea.png" })
        expect(sentBody().host_id).toBe(13)
        expect(sentBody().host).toBeUndefined()
        // The cookie "user" is saved again: new photo, email of the session kept
        const savedUser = cookieStore.set.mock.calls.find(([name]) => name === "user")?.[1]
        expect(JSON.parse(savedUser)).toEqual({ ...ACCOUNT, picture: "http://localhost:8000/uploads/5-lea.png" })
    })

    it("même nom, photo retirée : le compte reste l'hôte, sans photo", async () => {
        updateUser.mockResolvedValue({ success: true, data: { ...ACCOUNT, email: undefined, picture: null } })

        await expect(createPropertyAction(undefined, form({ hostPicture: undefined }))).rejects.toThrow("NEXT_REDIRECT")

        expect(updateUser).toHaveBeenCalledWith(13, { picture: null })
        expect(sentBody().host_id).toBe(13)
    })

    it("nom et photo du compte inchangés : aucune mise à jour du compte", async () => {
        await expect(createPropertyAction(undefined, form())).rejects.toThrow("NEXT_REDIRECT")

        expect(updateUser).not.toHaveBeenCalled()
        expect(cookieStore.set).not.toHaveBeenCalled()
    })

    it("compte effacé par une remise à zéro du backend : page de connexion, rien n'est envoyé", async () => {
        // Like the real one: redirect() to /login?expired=1 (it throws)
        ensureSessionAccount.mockImplementation(async () => redirect("/login?expired=1"))

        await expect(
            createPropertyAction(undefined, form({ hostPicture: "/uploads/5-lea.png" }))
        ).rejects.toThrow("NEXT_REDIRECT /login?expired=1")

        expect(ensureSessionAccount).toHaveBeenCalledWith(ACCOUNT)
        expect(updateUser).not.toHaveBeenCalled()
        expect(createProperty).not.toHaveBeenCalled()
    })

    it("backend injoignable pendant la vérification du compte : son message, ce qui a été tapé est gardé", async () => {
        ensureSessionAccount.mockResolvedValue({ success: false, status: 0, message: "Une erreur est survenue, veuillez réessayer ultérieurement" })

        const state = await createPropertyAction(undefined, form())

        expect(state?.message).toBe("Une erreur est survenue, veuillez réessayer ultérieurement")
        expect(state?.values.title).toBe("Loft lumineux")
        expect(createProperty).not.toHaveBeenCalled()
    })

    it("photo du compte refusée par le backend : son message, le logement n'est pas créé", async () => {
        updateUser.mockResolvedValue({ success: false, status: 404, message: "Votre compte n'existe plus\u00a0: reconnectez-vous" })

        const state = await createPropertyAction(undefined, form({ hostPicture: "/uploads/5-lea.png" }))

        expect(state?.message).toBe("Votre compte n'existe plus\u00a0: reconnectez-vous")
        expect(state?.values.title).toBe("Loft lumineux")
        expect(createProperty).not.toHaveBeenCalled()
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
