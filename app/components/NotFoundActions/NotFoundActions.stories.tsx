import preview from "@/.storybook/preview"
import NotFoundActions from "./NotFoundActions"

// Buttons of the 404 page (app/not-found.tsx).
const meta = preview.meta({
    title: "Mise en page/NotFoundActions",
    component: NotFoundActions,
})

export const Default = meta.story({})
