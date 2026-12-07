import preview from "@/.storybook/preview"
import Spinner from "./Spinner"

// Spinning arc ("Fade Arc"), in the color of the text around it.
const meta = preview.meta({
    title: "Design system/Spinner",
    component: Spinner,
})

/** 16 px, like in a button ("Connexion" while the form is sent) */
export const Default = meta.story({})

/** Bigger, red */
export const Large = meta.story({
    name: "Grand",
    args: { size: 40, className: "text-red-main" },
})
