import { afterEach, describe, expect, it, vi } from "vitest"
import { errorMessage, formatDate, formatPrice, galleryPictures, NETWORK_ERROR_MESSAGE, propertyUrl } from "./utils"

// Unit tests of the small helpers of app/lib/utils.ts (French texts for the interface)

describe("errorMessage (message d'erreur en français)", () => {
    it("traduit un message connu du backend, quel que soit le code", () => {
        expect(errorMessage(400, "property", "title is required")).toBe("Le titre est obligatoire")
    })

    it("sinon, prend le message de la route (contexte) pour ce code", () => {
        expect(errorMessage(401, "login", "invalid credentials")).toBe("Email ou mot de passe incorrect")
        expect(errorMessage(409, "register")).toBe("Un compte existe déjà avec cet email")
        expect(errorMessage(404, "property")).toBe("Ce logement n'existe pas ou plus")
    })

    it("sinon, le message par défaut du code", () => {
        expect(errorMessage(403)).toBe("Vous n'avez pas le droit de faire cette action")
        // The context "login" has no message for 404: the default one
        expect(errorMessage(404, "login")).toBe("Cet élément n'existe pas ou plus")
    })

    it("code inconnu (500, serveur en panne…) : le message général", () => {
        expect(errorMessage(500)).toBe(NETWORK_ERROR_MESSAGE)
        expect(errorMessage(0)).toBe(NETWORK_ERROR_MESSAGE)
    })

    it("message du backend vide : jamais un message vide", () => {
        // api.ts gives response.statusText when the backend sends no { error }:
        // it is "" with HTTP/2 (e.g. behind a host like Vercel or Render)
        expect(errorMessage(404, "property", "")).toBe("Ce logement n'existe pas ou plus")
        expect(errorMessage(500, undefined, "")).toBe(NETWORK_ERROR_MESSAGE)
    })
})

describe("formatPrice", () => {
    // Like the mockups: "€" right after the number. fr-FR: a narrow no-break space between thousands (\u202f)
    it("prix rond : sans décimales", () => {
        expect(formatPrice(95)).toBe("95€")
    })

    it("prix avec centimes : 2 décimales et une virgule", () => {
        expect(formatPrice(89.5)).toBe("89,50€")
    })

    it("milliers séparés par une espace", () => {
        expect(formatPrice(1200)).toBe("1\u202f200€")
    })
})

describe("formatDate", () => {
    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it("date SQLite du backend (UTC, sans T ni Z) → date française", () => {
        expect(formatDate("2026-11-26 13:56:34")).toBe("26 novembre 2026")
    })

    it("lue en heure UTC puis affichée à l'heure de Paris : 23 h 30 UTC le 30/11 = le 1er décembre", () => {
        // On a computer in Tokyo: read as Tokyo time (no "Z"), it would be 15 h 30 in Paris, the 30th
        vi.stubEnv("TZ", "Asia/Tokyo")

        expect(formatDate("2026-11-30 23:30:00")).toBe("1 décembre 2026")
    })

    it("date ISO complète : lue telle quelle", () => {
        expect(formatDate("2026-07-14T10:00:00Z")).toBe("14 juillet 2026")
    })

    it("pas de date : texte vide", () => {
        expect(formatDate(null)).toBe("")
        expect(formatDate(undefined)).toBe("")
        expect(formatDate("")).toBe("")
    })
})

describe("propertyUrl", () => {
    it("URL lisible du logement : son slug", () => {
        expect(propertyUrl({ slug: "appartement-cosy" })).toBe("/property/appartement-cosy")
    })

    it("caractères spéciaux encodés (le slug du backend n'en a pas, mais l'URL reste valide)", () => {
        expect(propertyUrl({ slug: "a b/c" })).toBe("/property/a%20b%2Fc")
    })
})

describe("galleryPictures (photos de la fiche d'un logement)", () => {
    it("logement ajouté avec le formulaire : la couverture (absente de pictures) passe en premier", () => {
        expect(galleryPictures({ cover: "/uploads/cover.jpg", pictures: ["/uploads/a.jpg", "/uploads/b.png"] }))
            .toEqual(["/uploads/cover.jpg", "/uploads/a.jpg", "/uploads/b.png"])
    })

    it("logement du seed : la couverture déjà dans pictures n'apparaît qu'une fois, en premier", () => {
        expect(galleryPictures({ cover: "b.jpg", pictures: ["a.jpg", "b.jpg", "c.jpg"] }))
            .toEqual(["b.jpg", "a.jpg", "c.jpg"])
    })

    it("sans couverture : les photos telles quelles", () => {
        expect(galleryPictures({ cover: null, pictures: ["a.jpg"] })).toEqual(["a.jpg"])
    })

    it("sans photo du tout : une liste vide (le cadre gris de la galerie)", () => {
        expect(galleryPictures({ cover: null })).toEqual([])
    })
})
