import preview from "@/.storybook/preview"
import { createPropertyAction } from "@/app/lib/actions"
import { expect, mocked, spyOn, userEvent, within } from "storybook/test"
import AddPropertyForm from "./AddPropertyForm"

// Form of the "Ajouter une propriété" page (mockups desktop and mobile).
// In Storybook: createPropertyAction is a fake function (sb.mock), and the answer of
// /api/upload (the images) is faked too.
const meta = preview.meta({
    title: "Formulaires/AddPropertyForm",
    component: AddPropertyForm,
    args: { account: { name: "Léa Propriétaire", picture: null } },
    parameters: { layout: "fullscreen" },
    globals: { viewport: { value: "kasaDesktop" } },
    decorators: [
        // Like the page: content 1168 px wide at most, centered
        (Story) => (
            <main className="mx-auto w-full max-w-[1200px] px-4 py-10">
                <Story />
            </main>
        ),
    ],
    beforeEach: () => {
        const upload = spyOn(window, "fetch").mockImplementation(async () =>
            Response.json({ url: "/uploads/1796476764777-17f7e4d3.jpg" }, { status: 201 })
        )
        return () => upload.mockRestore()
    },
})

/** Desktop: 2 columns of cards */
export const Desktop = meta.story({ name: "Ordinateur" })

/** Mobile: the cards one under the other */
export const Mobile = meta.story({
    globals: { viewport: { value: "kasaMobile" } },
})

/** Fields filled but no image nor equipment: the errors sent back by the Server Action */
export const Errors = meta.story({
    name: "Erreurs",
    beforeEach: () => {
        mocked(createPropertyAction).mockResolvedValue({
            message: "Le logement n'a pas pu être ajouté",
            errors: ["Ajoutez une image de couverture", "Ajoutez au moins une image du logement", "Cochez au moins un équipement"],
            values: {
                title: "Loft lumineux",
                description: "Un loft plein de lumière.",
                postalCode: "75011",
                location: "Ile de France - Paris 11e",
                price: "95",
                hostName: "Léa Propriétaire",
                equipments: [],
            },
        })
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.type(canvas.getByLabelText("Titre de la propriété"), "Loft lumineux")
        await userEvent.type(canvas.getByLabelText("Description"), "Un loft plein de lumière.")
        await userEvent.type(canvas.getByLabelText("Code postal"), "75011")
        await userEvent.type(canvas.getByLabelText("Localisation"), "Ile de France - Paris 11e")
        await userEvent.type(canvas.getByLabelText("Prix par nuit (€)"), "95")
        await userEvent.click(canvas.getByRole("button", { name: "Ajouter" }))
        await expect(await canvas.findByRole("alert")).toHaveTextContent("Le logement n'a pas pu être ajouté")
    },
})
