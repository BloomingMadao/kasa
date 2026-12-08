import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import HostCard from "./HostCard"

// Unit tests of the "Votre hôte" card of the property page: where its 2 buttons lead

describe("HostCard (votre hôte)", () => {
    it("« Contacter l'hôte » : la messagerie avec l'hôte dans la liste ; « Envoyer un message » : sa conversation ouverte", () => {
        render(<HostCard propertyId="c67ab8a7" host={{ id: 1, name: "Nathalie Jean", picture: null }} rating={4.5} />)

        expect(screen.getByRole("link", { name: "Contacter l’hôte" })).toHaveAttribute("href", "/messaging?property=c67ab8a7")
        expect(screen.getByRole("link", { name: "Envoyer un message" })).toHaveAttribute("href", "/messaging?property=c67ab8a7&c=host-1")
    })

    it("hôte inconnu (sans id) : les 2 boutons ouvrent seulement la messagerie", () => {
        render(<HostCard propertyId="c67ab8a7" />)

        expect(screen.getByText("Hôte inconnu")).toBeInTheDocument()
        expect(screen.getByRole("link", { name: "Envoyer un message" })).toHaveAttribute("href", "/messaging?property=c67ab8a7")
    })

    it("l'utilisateur connecté est l'hôte : pas de bouton de contact, un texte à la place", () => {
        render(<HostCard propertyId="c67ab8a7" host={{ id: 13, name: "Léa Propriétaire", picture: null }} isHost />)

        expect(screen.getByText("Vous êtes l’hôte de ce logement.")).toBeInTheDocument()
        expect(screen.queryByRole("link", { name: "Contacter l’hôte" })).not.toBeInTheDocument()
        expect(screen.queryByRole("link", { name: "Envoyer un message" })).not.toBeInTheDocument()
    })
})
