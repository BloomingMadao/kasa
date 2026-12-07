import preview from "@/.storybook/preview"
import Footer from "./Footer"

// Footer of every page: logo and copyright.
const meta = preview.meta({
    title: "Mise en page/Footer",
    component: Footer,
    parameters: { layout: "fullscreen" },
})

export const Default = meta.story({})
