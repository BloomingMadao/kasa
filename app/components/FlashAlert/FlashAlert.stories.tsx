import preview from "@/.storybook/preview"
import FlashAlert from "./FlashAlert"

// Green message shown once after an action (page of a property after "Ajouter": ?added=1).
const meta = preview.meta({
    title: "Design system/FlashAlert",
    component: FlashAlert,
    decorators: [
        (Story) => (
            <div className="w-[360px]">
                <Story />
            </div>
        ),
    ],
})

/** After adding a property (closed with the cross) */
export const PropertyAdded = meta.story({
    name: "Logement ajouté",
    args: { message: "Votre logement a bien été ajouté", param: "added" },
})
