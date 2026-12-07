import preview from "@/.storybook/preview"
import { fn } from "storybook/test"
import Input from "./Input"

// Form field of the design system (Figma "Form"): label above the field.
// 5 variants: Text, text_long, add_image, delete_image, Checkbox.
const meta = preview.meta({
    title: "Design system/Input",
    component: Input,
    decorators: [
        (Story) => (
            <div className="w-[320px]">
                <Story />
            </div>
        ),
    ],
})

/** One-line field (default). Here an email: phone keyboard with "@" */
export const Text = meta.story({
    args: { label: "Adresse email", name: "email", type: "email", autoComplete: "email" },
})

/** With a placeholder ("aide contextuelle" of the mockup) */
export const WithPlaceholder = meta.story({
    name: "Text (aide contextuelle)",
    args: { label: "Titre de la propriété", placeholder: "Ex : Appartement cosy au coeur de paris" },
})

/** Multi-line field: the user can make it taller (grip in the bottom right corner) */
export const TextLong = meta.story({
    args: { variant: "text_long", label: "Description", placeholder: "Décrivez votre propriété en détail..." },
})

/** Field + red "+" button (Enter does the same): "Ajouter une catégorie personnalisée" */
export const AddImage = meta.story({
    args: {
        variant: "add_image",
        label: "Ajouter une catégorie personnalisée",
        placeholder: "Nouveau tag",
        onAdd: fn(),
        actionLabel: "Ajouter la catégorie",
    },
})

/** Field + red "×" button, to remove the item */
export const DeleteImage = meta.story({
    args: {
        variant: "delete_image",
        label: "Image du logement",
        defaultValue: "salon.jpg",
        onDelete: fn(),
        actionLabel: "Supprimer salon.jpg",
    },
})

/** Box + its text (CheckBox component): the equipments of the property */
export const Checkbox = meta.story({
    args: { variant: "checkbox", label: "WIFI", name: "equipments", value: "WIFI" },
})
