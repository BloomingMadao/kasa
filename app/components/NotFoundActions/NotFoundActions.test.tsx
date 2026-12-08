import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import NotFoundActions from "./NotFoundActions"

// Unit test of the 2 buttons of the 404 page (app/not-found.tsx)

describe("NotFoundActions (boutons de la page 404)", () => {
    it("« Accueil » ouvre l'accueil, « Logements » la liste des logements de l'accueil", () => {
        render(<NotFoundActions />)

        expect(screen.getByRole("link", { name: "Accueil" })).toHaveAttribute("href", "/homepage")
        expect(screen.getByRole("link", { name: "Logements" })).toHaveAttribute("href", "/homepage#logements")
    })
})
