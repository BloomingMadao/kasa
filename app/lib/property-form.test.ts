import { describe, expect, it } from "vitest"
import { CATEGORIES, EQUIPMENTS, IMAGE_TYPES, imageFileError, MAX_IMAGE_SIZE, POSTAL_CODE_REGEX } from "./property-form"

// Unit tests of the rules of the "Ajouter une propriété" form (app/lib/property-form.ts),
// shared by the page and the server

/** A file with only what imageFileError reads */
function file(name: string, type: string, size = 1000) {
    return { name, type, size }
}

describe("imageFileError (limite de format et de taille)", () => {
    it("accepte les formats d'image affichables par tous les navigateurs", () => {
        for (const type of IMAGE_TYPES) expect(imageFileError(file("photo", type))).toBeNull()
    })

    it("refuse un fichier qui n'est pas une image, et les SVG et HEIC", () => {
        expect(imageFileError(file("notes.txt", "text/plain"))).toBe(
            "«\u00a0notes.txt\u00a0» n’est pas une image acceptée (JPG, PNG, WebP, AVIF ou GIF)"
        )
        expect(imageFileError(file("logo.svg", "image/svg+xml"))).not.toBeNull()
        expect(imageFileError(file("IMG_0001.heic", "image/heic"))).not.toBeNull()
    })

    it("accepte 4 Mo tout juste, refuse au-delà", () => {
        expect(imageFileError(file("ok.jpg", "image/jpeg", MAX_IMAGE_SIZE))).toBeNull()
        expect(imageFileError(file("big.jpg", "image/jpeg", MAX_IMAGE_SIZE + 1))).toBe("«\u00a0big.jpg\u00a0» dépasse 4\u00a0Mo")
    })
})

describe("listes et code postal", () => {
    it("24 équipements et 9 catégories, sans doublon (maquette)", () => {
        expect(new Set(EQUIPMENTS).size).toBe(24)
        expect(new Set(CATEGORIES).size).toBe(9)
    })

    it("code postal : exactement 5 chiffres", () => {
        expect(POSTAL_CODE_REGEX.test("75011")).toBe(true)
        expect(POSTAL_CODE_REGEX.test("20200")).toBe(true)
        for (const wrong of ["7501", "750111", "2A000", "75 011", ""]) expect(POSTAL_CODE_REGEX.test(wrong)).toBe(false)
    })
})
