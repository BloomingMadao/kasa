import { describe, expect, it, vi } from "vitest"
import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { FavoritesProvider } from "@/app/context/FavoritesContext"
import FavOff from "@/public/image/fav-off.svg"
import FavOn from "@/public/image/fav-on.svg"
import FavoriteButton from "./FavoriteButton"

// Unit tests of the favorites (backlog "Ajouter aux favoris": Context + localStorage)

const USER_ID = 12
const KEY = "kasa-favorites-12"

/** Renders a heart inside the favorites provider of the user 12 (like app/(protected)/layout.tsx) */
function renderHeart(propertyId = "c67ab8a7", userId: number | null = USER_ID) {
    return render(
        <FavoritesProvider userId={userId}>
            <FavoriteButton propertyId={propertyId} propertyTitle="Appartement cosy" />
        </FavoritesProvider>
    )
}

function heart() {
    return screen.getByRole("button", { name: "Mettre en favori : Appartement cosy" })
}

/**
 * Image of the grey heart (fav-off.svg) or of the red heart (fav-on.svg) inside a heart button.
 * Vite turns small .svg files into a data URL ("data:image/svg+xml,..."): the file name isn't
 * in the src, so the src is compared with the one of the same import
 */
function heartImage(container: HTMLElement, file: string | { src: string }) {
    const src = typeof file === "string" ? file : file.src
    return Array.from(container.querySelectorAll("img")).find((img) => img.getAttribute("src") === src)
}

/** List of the favorite ids saved in localStorage */
function saved(key = KEY) {
    return JSON.parse(localStorage.getItem(key) ?? "null")
}

describe("Favoris (FavoriteButton + FavoritesContext)", () => {
    it("n'est pas en favori au départ : cœur gris", () => {
        const { container } = renderHeart()

        expect(heart()).toHaveAttribute("aria-pressed", "false")
        // The grey heart is shown, the red one hidden
        expect(heartImage(container, FavOff)).not.toHaveClass("hidden")
        expect(heartImage(container, FavOn)).toHaveClass("hidden")
    })

    it("un clic ajoute le logement aux favoris : cœur rouge, enregistré dans localStorage", async () => {
        const user = userEvent.setup()
        const { container } = renderHeart()

        await user.click(heart())

        expect(heart()).toHaveAttribute("aria-pressed", "true")
        expect(heartImage(container, FavOn)).not.toHaveClass("hidden")
        expect(heartImage(container, FavOff)).toHaveClass("hidden")
        expect(saved()).toEqual(["c67ab8a7"])
    })

    it("un 2e clic retire le logement des favoris", async () => {
        const user = userEvent.setup()
        renderHeart()

        await user.click(heart())
        await user.click(heart())

        expect(heart()).toHaveAttribute("aria-pressed", "false")
        expect(saved()).toEqual([])
    })

    it("retrouve les favoris enregistrés quand on revient sur le site (même session)", () => {
        localStorage.setItem(KEY, JSON.stringify(["b9123946", "c67ab8a7"]))

        renderHeart()

        expect(heart()).toHaveAttribute("aria-pressed", "true")
    })

    it("garde une liste par compte : les favoris d'un autre compte ne sont pas repris", () => {
        localStorage.setItem("kasa-favorites-13", JSON.stringify(["c67ab8a7"]))

        renderHeart()

        expect(heart()).toHaveAttribute("aria-pressed", "false")
    })

    it("change tous les cœurs du même logement en même temps (Context partagé)", async () => {
        const user = userEvent.setup()
        render(
            <FavoritesProvider userId={USER_ID}>
                <FavoriteButton propertyId="c67ab8a7" propertyTitle="Appartement cosy" />
                <FavoriteButton propertyId="c67ab8a7" propertyTitle="Appartement cosy" />
                <FavoriteButton propertyId="b9123946" propertyTitle="Studio" />
            </FavoritesProvider>
        )
        const [first, second] = screen.getAllByRole("button", { name: "Mettre en favori : Appartement cosy" })

        await user.click(first)

        expect(first).toHaveAttribute("aria-pressed", "true")
        expect(second).toHaveAttribute("aria-pressed", "true")
        // The other property doesn't change
        expect(screen.getByRole("button", { name: "Mettre en favori : Studio" })).toHaveAttribute("aria-pressed", "false")
    })

    it("se met à jour quand un autre onglet change les favoris (événement storage)", () => {
        renderHeart()

        act(() => {
            localStorage.setItem(KEY, JSON.stringify(["c67ab8a7"]))
            window.dispatchEvent(new StorageEvent("storage", { key: KEY }))
        })

        expect(heart()).toHaveAttribute("aria-pressed", "true")
    })

    it("ignore une valeur invalide dans localStorage (aucun favori, pas d'erreur)", async () => {
        const user = userEvent.setup()
        localStorage.setItem(KEY, "pas du JSON")

        renderHeart()
        expect(heart()).toHaveAttribute("aria-pressed", "false")

        // And the list is written again correctly at the next click
        await user.click(heart())
        expect(saved()).toEqual(["c67ab8a7"])
    })

    it("signale clairement un cœur utilisé sans FavoritesProvider", () => {
        // React writes the error in the console: hidden here to keep the test output readable
        const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})

        expect(() => render(<FavoriteButton propertyId="c67ab8a7" propertyTitle="Appartement cosy" />)).toThrow(
            "useFavorites() must be used inside <FavoritesProvider>"
        )

        consoleError.mockRestore()
    })
})
