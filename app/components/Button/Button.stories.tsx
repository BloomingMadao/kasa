import preview from "@/.storybook/preview"
import { fn } from "storybook/test"
import Button from "./Button"

// Button of the design system (Figma "Button"): 3 variants (enable, disabled, secondary)
// and 3 types (text, icon + text, icon only). With href, it is a link (<Link>).
const meta = preview.meta({
    title: "Design system/Button",
    component: Button,
    args: { onClick: fn() },
    argTypes: {
        icon: { control: "select", options: [undefined, "back", "plus", "send", "close", "message"] },
    },
})

/** Red button, text only (e.g. "Ajouter") */
export const Enable = meta.story({
    args: { children: "Ajouter" },
})

/** Grey button that can't be clicked (native disabled attribute) */
export const Disabled = meta.story({
    args: { children: "Ajouter", variant: "disabled" },
})

/** Grey but clickable, with an icon: the "Retour" buttons of the pages */
export const SecondaryWithIcon = meta.story({
    name: "Secondary (icône + texte)",
    args: { children: "Retour", variant: "secondary", icon: "back", href: "/homepage" },
})

/** Icon only, 32 px: aria-label is required (e.g. send a message) */
export const IconOnly = meta.story({
    name: "Icône seule",
    args: { icon: "send", "aria-label": "Envoyer le message" },
})
