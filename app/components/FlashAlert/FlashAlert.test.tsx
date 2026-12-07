import { beforeEach, describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import FlashAlert from "./FlashAlert"

// Unit tests of FlashAlert (green message after adding a property: /property/<slug>?added=1)

beforeEach(() => {
    window.history.replaceState(null, "", "/property/loft-lumineux?added=1")
})

describe("FlashAlert", () => {
    it("affiche le message en vert (role status)", () => {
        render(<FlashAlert message="Votre logement a bien été ajouté" param="added" />)

        const alert = screen.getByRole("status")
        expect(alert).toHaveTextContent("Votre logement a bien été ajouté")
        expect(alert).toHaveClass("alert-success")
    })

    it("enlève ?added=1 de l'adresse : un rechargement ne le réaffiche pas", () => {
        render(<FlashAlert message="Votre logement a bien été ajouté" param="added" />)

        expect(window.location.pathname).toBe("/property/loft-lumineux")
        expect(window.location.search).toBe("")
    })

    it("garde les autres paramètres de l'adresse", () => {
        window.history.replaceState(null, "", "/property/loft-lumineux?added=1&photo=2")

        render(<FlashAlert message="Votre logement a bien été ajouté" param="added" />)

        expect(window.location.search).toBe("?photo=2")
    })

    it("la croix le ferme", async () => {
        const user = userEvent.setup()
        render(<FlashAlert message="Votre logement a bien été ajouté" param="added" />)

        await user.click(screen.getByRole("button", { name: "Fermer l'alerte" }))

        expect(screen.queryByRole("status")).not.toBeInTheDocument()
    })
})
