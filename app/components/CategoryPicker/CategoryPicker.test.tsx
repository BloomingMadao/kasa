import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import CategoryPicker from "./CategoryPicker"

// Unit tests of the "Catégories" block of the "Ajouter une propriété" form

/** The categories sent with the form (hidden fields name="tags") */
function sentTags() {
    return Array.from(document.querySelectorAll<HTMLInputElement>("input[type=hidden][name=tags]")).map((input) => input.value)
}

/** The tags shown, in order (the buttons with aria-pressed) */
function shownTags() {
    return Array.from(document.querySelectorAll("button[aria-pressed]")).map((button) => button.textContent)
}

describe("CategoryPicker (catégories)", () => {
    it("affiche les 9 catégories de la maquette, aucune sélectionnée", () => {
        render(<CategoryPicker />)

        expect(screen.getByRole("group", { name: "Catégories" })).toBeInTheDocument()
        expect(shownTags()).toEqual(["Parc", "Night Life", "Culture", "Nature", "Touristique", "Vue sur mer", "Pour les couples", "Famille", "Forêt"])
        expect(screen.queryAllByRole("button", { pressed: true })).toHaveLength(0)
        expect(sentTags()).toEqual([])
    })

    it("un clic sélectionne une catégorie (envoyée avec le formulaire), un 2e clic la retire", async () => {
        const user = userEvent.setup()
        render(<CategoryPicker />)

        await user.click(screen.getByRole("button", { name: "Nature" }))
        await user.click(screen.getByRole("button", { name: "Parc" }))
        expect(screen.getByRole("button", { name: "Nature" })).toHaveAttribute("aria-pressed", "true")
        // In the order of the list
        expect(sentTags()).toEqual(["Parc", "Nature"])

        await user.click(screen.getByRole("button", { name: "Nature" }))
        expect(screen.getByRole("button", { name: "Nature" })).toHaveAttribute("aria-pressed", "false")
        expect(sentTags()).toEqual(["Parc"])
    })

    it("catégorie personnalisée : Entrée l'ajoute à la fin, déjà sélectionnée, et vide le champ", async () => {
        const user = userEvent.setup()
        render(<CategoryPicker />)
        const field = screen.getByRole("textbox", { name: "Ajouter une catégorie personnalisée" })
        expect(field).toHaveAttribute("placeholder", "Nouveau tag")
        expect(field).toHaveAttribute("maxlength", "30")

        // Spaces around removed, several spaces → one
        await user.type(field, "  Bord   de mer {Enter}")

        expect(shownTags().at(-1)).toBe("Bord de mer")
        expect(screen.getByRole("button", { name: "Bord de mer" })).toHaveAttribute("aria-pressed", "true")
        expect(sentTags()).toEqual(["Bord de mer"])
        expect(field).toHaveValue("")
    })

    it("le bouton « + » et « +Ajouter un tag » ajoutent aussi", async () => {
        const user = userEvent.setup()
        render(<CategoryPicker />)
        const field = screen.getByRole("textbox", { name: "Ajouter une catégorie personnalisée" })

        await user.type(field, "Calme")
        await user.click(screen.getByRole("button", { name: "Ajouter la catégorie" }))
        await user.type(field, "Montagne")
        await user.click(screen.getByRole("button", { name: "+Ajouter un tag" }))

        expect(sentTags()).toEqual(["Calme", "Montagne"])
    })

    it("une catégorie déjà dans la liste (majuscules ignorées) est seulement sélectionnée", async () => {
        const user = userEvent.setup()
        render(<CategoryPicker />)

        await user.type(screen.getByRole("textbox", { name: "Ajouter une catégorie personnalisée" }), "night life{Enter}")

        expect(shownTags()).toHaveLength(9)
        expect(sentTags()).toEqual(["Night Life"])
    })

    it("champ vide : « +Ajouter un tag » place le curseur dans le champ, sans rien ajouter", async () => {
        const user = userEvent.setup()
        render(<CategoryPicker />)

        await user.click(screen.getByRole("button", { name: "+Ajouter un tag" }))

        expect(screen.getByRole("textbox", { name: "Ajouter une catégorie personnalisée" })).toHaveFocus()
        expect(shownTags()).toHaveLength(9)
        expect(sentTags()).toEqual([])
    })
})
