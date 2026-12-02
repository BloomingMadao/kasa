import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { FavoritesProvider } from "@/app/context/FavoritesContext"
import type { Property } from "@/app/lib/types"
import FavoritesList from "./FavoritesList"

// Unit tests of the "Vos favoris" list (backlog: "Le logement apparaît dans « Vos favoris »")

const KEY = "kasa-favorites-12"

/** A property with only what the card needs */
function property(id: string, slug: string, title: string): Property {
    return { id, slug, title, cover: null, location: "Ile de France - Paris 17e", price_per_night: 100 }
}

const PROPERTIES = [
    property("c67ab8a7", "appartement-cosy", "Appartement cosy"),
    property("b9123946", "magnifique-appartement-proche-canal-saint-martin", "Magnifique appartement proche Canal Saint Martin"),
    property("46d188c5", "studio-de-charme-buttes-chaumont", "Studio de charme - Buttes Chaumont"),
]

function renderList() {
    return render(
        <FavoritesProvider userId={12}>
            <FavoritesList properties={PROPERTIES} />
        </FavoritesProvider>
    )
}

/** Titles of the cards shown */
function cardTitles() {
    return screen.queryAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)
}

describe("FavoritesList (page Vos favoris)", () => {
    it("affiche seulement les logements en favori, dans l'ordre de l'accueil", () => {
        localStorage.setItem(KEY, JSON.stringify(["46d188c5", "c67ab8a7"]))

        renderList()

        expect(cardTitles()).toEqual(["Appartement cosy", "Studio de charme - Buttes Chaumont"])
        // Every heart of the list is red
        for (const heart of screen.getAllByRole("button", { name: /^Mettre en favori/ })) {
            expect(heart).toHaveAttribute("aria-pressed", "true")
        }
        // Each card leads to the page of its property (readable URL: the slug)
        expect(screen.getByRole("link", { name: "Appartement cosy" })).toHaveAttribute("href", "/property/appartement-cosy")
    })

    it("sans favori, affiche un message et un lien vers les logements", () => {
        renderList()

        expect(cardTitles()).toEqual([])
        expect(screen.getByText("Vous n’avez pas encore de favori.")).toBeInTheDocument()
        expect(screen.getByRole("link", { name: "Voir les logements" })).toHaveAttribute("href", "/homepage")
    })

    it("retire la carte quand on décoche son cœur", async () => {
        const user = userEvent.setup()
        localStorage.setItem(KEY, JSON.stringify(["c67ab8a7", "b9123946"]))
        renderList()

        await user.click(screen.getByRole("button", { name: "Mettre en favori : Appartement cosy" }))

        expect(cardTitles()).toEqual(["Magnifique appartement proche Canal Saint Martin"])
        expect(JSON.parse(localStorage.getItem(KEY) ?? "null")).toEqual(["b9123946"])
    })

    it("ignore les favoris d'un logement qui n'existe plus", () => {
        localStorage.setItem(KEY, JSON.stringify(["supprime", "b9123946"]))

        renderList()

        expect(cardTitles()).toEqual(["Magnifique appartement proche Canal Saint Martin"])
    })
})
