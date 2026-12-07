import { describe, expect, it } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import PropertyGallery from "./PropertyGallery"

// Unit tests of the carousel of the property page (backlog "Afficher les détails d'une propriété")

const TITLE = "Appartement cosy"
const PICTURES = ["/photos/1.jpg", "/photos/2.jpg", "/photos/3.jpg", "/photos/4.jpg", "/photos/5.jpg"]

/** Alt text of the photo shown in the big frame: the only photo screen readers can see
 * (the others are aria-hidden, and getByRole ignores what is aria-hidden) */
function shownPhoto() {
    return screen.getByRole("img", { name: /photo \d+ sur \d+/ }).getAttribute("alt")
}

/** Numbers of the photos shown as thumbnails, e.g. [2, 3, 4, 5] */
function thumbnails() {
    return screen
        .queryAllByRole("button", { name: /^Afficher la photo/ })
        .map((button) => Number(button.getAttribute("aria-label")?.match(/photo (\d+)/)?.[1]))
}

describe("PropertyGallery (carrousel)", () => {
    it("affiche la 1re photo, les 2 flèches et les 4 photos suivantes en miniatures", () => {
        render(<PropertyGallery pictures={PICTURES} title={TITLE} />)

        expect(shownPhoto()).toBe("Appartement cosy, photo 1 sur 5")
        expect(screen.getByRole("button", { name: "Photo précédente" })).toBeInTheDocument()
        expect(screen.getByRole("button", { name: "Photo suivante" })).toBeInTheDocument()
        expect(thumbnails()).toEqual([2, 3, 4, 5])
        // Text read by screen readers after each change
        expect(screen.getByText("Photo 1 sur 5")).toHaveAttribute("aria-live", "polite")
    })

    it("la flèche suivante affiche la photo suivante, la flèche précédente revient en arrière", async () => {
        const user = userEvent.setup()
        render(<PropertyGallery pictures={PICTURES} title={TITLE} />)

        await user.click(screen.getByRole("button", { name: "Photo suivante" }))
        expect(shownPhoto()).toBe("Appartement cosy, photo 2 sur 5")
        expect(thumbnails()).toEqual([3, 4, 5, 1])

        await user.click(screen.getByRole("button", { name: "Photo précédente" }))
        expect(shownPhoto()).toBe("Appartement cosy, photo 1 sur 5")
    })

    it("boucle entre la dernière et la première photo, dans les deux sens", async () => {
        const user = userEvent.setup()
        render(<PropertyGallery pictures={PICTURES} title={TITLE} />)

        // Before the 1st photo: the last one
        await user.click(screen.getByRole("button", { name: "Photo précédente" }))
        expect(shownPhoto()).toBe("Appartement cosy, photo 5 sur 5")

        // After the last photo: the 1st one
        await user.click(screen.getByRole("button", { name: "Photo suivante" }))
        expect(shownPhoto()).toBe("Appartement cosy, photo 1 sur 5")
    })

    it("se manipule au clavier : Tab pour l'atteindre, puis les flèches → et ←", async () => {
        const user = userEvent.setup()
        render(<PropertyGallery pictures={PICTURES} title={TITLE} />)

        await user.tab()
        expect(screen.getByRole("region", { name: "Photos de Appartement cosy" })).toHaveFocus()

        await user.keyboard("{ArrowRight}")
        expect(shownPhoto()).toBe("Appartement cosy, photo 2 sur 5")

        await user.keyboard("{ArrowLeft}{ArrowLeft}")
        expect(shownPhoto()).toBe("Appartement cosy, photo 5 sur 5")

        // The arrows and the thumbnails are buttons: reachable with Tab, pressed with Enter
        await user.tab()
        expect(screen.getByRole("button", { name: "Photo précédente" })).toHaveFocus()
        await user.keyboard("{Enter}")
        expect(shownPhoto()).toBe("Appartement cosy, photo 4 sur 5")
    })

    it("un clic sur une miniature affiche cette photo", async () => {
        const user = userEvent.setup()
        render(<PropertyGallery pictures={PICTURES} title={TITLE} />)

        await user.click(screen.getByRole("button", { name: "Afficher la photo 4 sur 5" }))
        expect(shownPhoto()).toBe("Appartement cosy, photo 4 sur 5")
        expect(thumbnails()).toEqual([5, 1, 2, 3])
    })

    it("n'affiche pas les flèches ni les miniatures quand il n'y a qu'une photo", () => {
        render(<PropertyGallery pictures={["/photos/1.jpg"]} title={TITLE} />)

        expect(shownPhoto()).toBe("Appartement cosy, photo 1 sur 1")
        expect(screen.queryByRole("button", { name: "Photo précédente" })).not.toBeInTheDocument()
        expect(screen.queryByRole("button", { name: "Photo suivante" })).not.toBeInTheDocument()
        expect(thumbnails()).toEqual([])
        // Nothing to change: the carousel isn't reachable with Tab
        expect(screen.getByRole("region")).not.toHaveAttribute("tabindex")
    })

    it("garde une hauteur fixe et coupe les photos dans le cadre, avec un fondu entre 2 photos", () => {
        render(<PropertyGallery pictures={PICTURES} title={TITLE} />)

        // Fixed height (422 px on mobile, the height of the grid on desktop)
        expect(screen.getByRole("region")).toHaveClass("h-[422px]", "overflow-hidden")
        // object-cover: the photo fills the frame, centered and cropped
        const photo = screen.getByRole("img", { name: /photo 1 sur 5/ })
        expect(photo).toHaveClass("object-cover", "transition-opacity", "opacity-100")
    })

    it("n'affiche pas de carrousel sans photo", () => {
        render(<PropertyGallery pictures={[]} title={TITLE} />)

        expect(screen.queryByRole("region")).not.toBeInTheDocument()
        expect(screen.queryByRole("img")).not.toBeInTheDocument()
    })
})
