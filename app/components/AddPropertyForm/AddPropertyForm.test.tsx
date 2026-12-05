import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { PropertyFormState } from "@/app/lib/actions"
import AddPropertyForm from "./AddPropertyForm"

// Unit tests of the "Ajouter une propriété" form, without server:
// the Server Action is replaced by a fake (its own tests: app/lib/actions-property.test.ts),
// fetch (the images sent to /api/upload) too. jsdom has no URL.createObjectURL: replaced.

const { createPropertyAction } = vi.hoisted(() => ({ createPropertyAction: vi.fn() }))
vi.mock("@/app/lib/actions", () => ({ createPropertyAction }))

const fetchMock = vi.fn()

beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock)
    URL.createObjectURL = vi.fn(() => "blob:copie")
    URL.revokeObjectURL = vi.fn()
    // jsdom can't scroll: the form scrolls to the error message
    Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
})

const ACCOUNT = { name: "Léa Propriétaire", picture: null }

/** Answer of /api/upload */
function uploaded(url: string) {
    return Promise.resolve({ ok: true, status: 201, redirected: false, json: async () => ({ url }) } as Response)
}

/** Fills the required text fields */
async function fillTexts(user: ReturnType<typeof userEvent.setup>) {
    await user.type(screen.getByLabelText("Titre de la propriété"), "Loft lumineux")
    await user.type(screen.getByLabelText("Description"), "Un loft plein de lumière.")
    await user.type(screen.getByLabelText("Code postal"), "75011")
    await user.type(screen.getByLabelText("Localisation"), "Paris 11e")
    await user.type(screen.getByLabelText("Prix par nuit (€)"), "95")
}

/** The hidden file field of the group named `label` */
function fileInput(label: string) {
    return screen.getByRole("group", { name: label }).querySelector<HTMLInputElement>("input[type=file]")!
}

describe("AddPropertyForm (page Ajouter une propriété)", () => {
    it("affiche les champs de la maquette (et le prix), obligatoires, le nom du compte déjà rempli", () => {
        render(<AddPropertyForm account={ACCOUNT} />)

        expect(screen.getByRole("heading", { level: 1, name: "Ajouter une propriété" })).toBeInTheDocument()
        for (const label of ["Titre de la propriété", "Description", "Code postal", "Localisation", "Prix par nuit (€)", "Nom de l’hôte"]) {
            expect(screen.getByLabelText(label)).toBeRequired()
        }
        expect(screen.getByLabelText("Titre de la propriété")).toHaveAttribute("placeholder", "Ex\u00a0: Appartement cosy au coeur de paris")
        // Phone keyboard with digits only (postal code), digits and comma (price)
        expect(screen.getByLabelText("Code postal")).toHaveAttribute("inputmode", "numeric")
        expect(screen.getByLabelText("Prix par nuit (€)")).toHaveAttribute("inputmode", "decimal")
        expect(screen.getByLabelText("Nom de l’hôte")).toHaveValue("Léa Propriétaire")
        for (const label of ["Image de couverture", "Image du logement", "Photo de profil"]) {
            expect(screen.getByRole("group", { name: label })).toBeInTheDocument()
        }
        // "+Ajouter une image": under "Image du logement" only (one profile photo)
        expect(within(screen.getByRole("group", { name: "Image du logement" })).getByRole("button", { name: "+Ajouter une image" })).toBeInTheDocument()
        expect(within(screen.getByRole("group", { name: "Photo de profil" })).queryByRole("button", { name: "+Ajouter une image" })).not.toBeInTheDocument()
        const equipments = within(screen.getByRole("group", { name: "Équipements" })).getAllByRole("checkbox")
        expect(equipments).toHaveLength(24)
        expect(equipments[0]).toHaveAccessibleName("Micro-Ondes")
        expect(screen.getByRole("group", { name: "Catégories" })).toBeInTheDocument()
    })

    it("photo du compte : déjà dans « Photo de profil », avec son nom de fichier", () => {
        render(<AddPropertyForm account={{ name: "Léa", picture: "http://localhost:8000/uploads/photo%20lea.jpg" }} />)

        expect(within(screen.getByRole("group", { name: "Photo de profil" })).getByText("photo lea.jpg")).toBeInTheDocument()
    })

    it("attend la fin de l'envoi des images avant d'envoyer le formulaire, puis envoie tout", async () => {
        const user = userEvent.setup()
        let finish!: (response: Response) => void
        fetchMock.mockReturnValueOnce(new Promise<Response>((resolve) => (finish = resolve)))
        fetchMock.mockReturnValueOnce(uploaded("/uploads/salon.jpg"))
        createPropertyAction.mockResolvedValue(undefined)
        render(<AddPropertyForm account={ACCOUNT} />)
        await fillTexts(user)
        await user.upload(fileInput("Image de couverture"), new File(["x"], "facade.jpg", { type: "image/jpeg" }))
        await user.upload(fileInput("Image du logement"), new File(["x"], "salon.jpg", { type: "image/jpeg" }))
        await user.click(screen.getByLabelText("WIFI"))
        await user.click(screen.getByRole("button", { name: "Parc" }))

        // The cover is still being sent: the form waits, with a message
        await user.click(screen.getByRole("button", { name: "Ajouter" }))
        expect(createPropertyAction).not.toHaveBeenCalled()
        expect(screen.getByRole("status")).toHaveTextContent("les images sont encore en cours d’envoi")

        finish(await uploaded("/uploads/facade.jpg"))
        await waitFor(() => expect(document.querySelector("input[name=cover]")).toHaveValue("/uploads/facade.jpg"))
        await user.click(screen.getByRole("button", { name: "Ajouter" }))

        await waitFor(() => expect(createPropertyAction).toHaveBeenCalledOnce())
        expect(screen.queryByRole("status")).not.toBeInTheDocument()
        const formData: FormData = createPropertyAction.mock.calls[0][1]
        expect(Object.fromEntries(["title", "postalCode", "price", "cover", "hostName"].map((name) => [name, formData.get(name)]))).toEqual({
            title: "Loft lumineux",
            postalCode: "75011",
            price: "95",
            cover: "/uploads/facade.jpg",
            hostName: "Léa Propriétaire",
        })
        expect(formData.getAll("pictures")).toEqual(["/uploads/salon.jpg"])
        expect(formData.getAll("equipments")).toEqual(["WIFI"])
        expect(formData.getAll("tags")).toEqual(["Parc"])
    })

    it("erreur renvoyée par l'action : le message et sa liste, les champs remplis de nouveau", async () => {
        const user = userEvent.setup()
        const error: PropertyFormState = {
            message: "Le logement n'a pas pu être ajouté",
            errors: ["Ajoutez une image de couverture", "Cochez au moins un équipement"],
            values: {
                title: "Loft lumineux",
                description: "Un loft plein de lumière.",
                postalCode: "75011",
                location: "Paris 11e",
                price: "95",
                hostName: "Léa Propriétaire",
                equipments: ["Four"],
            },
        }
        createPropertyAction.mockResolvedValue(error)
        render(<AddPropertyForm account={ACCOUNT} />)
        await fillTexts(user)
        await user.click(screen.getByLabelText("Four"))

        await user.click(screen.getByRole("button", { name: "Ajouter" }))

        const alert = await screen.findByRole("alert")
        expect(alert).toHaveTextContent("Le logement n'a pas pu être ajouté")
        expect(within(alert).getAllByRole("listitem").map((item) => item.textContent)).toEqual(error.errors)
        // React empties the form after the action: the fields come back with what was typed
        await waitFor(() => expect(screen.getByLabelText("Titre de la propriété")).toHaveValue("Loft lumineux"))
        expect(screen.getByLabelText("Four")).toBeChecked()

        await user.click(screen.getByRole("button", { name: "Fermer l'alerte" }))
        expect(screen.queryByRole("alert")).not.toBeInTheDocument()
    })
})
