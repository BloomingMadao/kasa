import preview from "@/.storybook/preview"
import { expect, userEvent, within } from "storybook/test"
import CategoryPicker from "./CategoryPicker"

// "Catégories" block of the "Ajouter une propriété" form: a click selects a category,
// "Ajouter une catégorie personnalisée" adds one (already selected).
const meta = preview.meta({
    title: "Formulaires/CategoryPicker",
    component: CategoryPicker,
    decorators: [
        (Story) => (
            <div className="w-[416px]">
                <Story />
            </div>
        ),
    ],
})

/** None selected */
export const Default = meta.story({ name: "Aucune sélection" })

/** 2 categories selected, one of them added by the host */
export const WithSelection = meta.story({
    name: "Avec sélection",
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.click(canvas.getByRole("button", { name: "Nature" }))
        await userEvent.type(canvas.getByLabelText("Ajouter une catégorie personnalisée"), "Bord de mer{Enter}")
        await expect(canvas.getByRole("button", { name: "Bord de mer" })).toHaveAttribute("aria-pressed", "true")
    },
})
