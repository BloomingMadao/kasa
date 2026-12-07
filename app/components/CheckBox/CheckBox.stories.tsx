import preview from "@/.storybook/preview"
import CheckBox from "./CheckBox"

// Native checkbox, redrawn like the mockup (12 px square, filled black when checked).
const meta = preview.meta({
    title: "Design system/CheckBox",
    component: CheckBox,
})

/** Box + text: a click on the text toggles the box too */
export const WithText = meta.story({
    name: "Avec texte",
    args: { children: "Micro-Ondes", name: "equipments", value: "Micro-Ondes" },
})

/** Checked */
export const Checked = meta.story({
    name: "Cochée",
    args: { children: "Micro-Ondes", defaultChecked: true },
})

/** Box alone: aria-label is required (screen readers have no text to read) */
export const BoxOnly = meta.story({
    name: "Case seule",
    args: { "aria-label": "Sélectionner le logement" },
})
