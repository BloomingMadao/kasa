import preview from "@/.storybook/preview"
import { fn } from "storybook/test"
import Tag from "./Tag"

// Grey label (equipments and categories of a property).
const meta = preview.meta({
    title: "Design system/Tag",
    component: Tag,
})

/** Label only */
export const Default = meta.story({
    args: { children: "Night Life" },
})

/** With a "×" button to remove it ("Supprimer Night Life" for screen readers) */
export const WithDelete = meta.story({
    name: "Avec suppression",
    args: { children: "Night Life", onDelete: fn() },
})
