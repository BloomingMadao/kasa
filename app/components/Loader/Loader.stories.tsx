import preview from "@/.storybook/preview"
import Loader from "./Loader"

// Shown while a page loads (app/(protected)/loading.tsx).
const meta = preview.meta({
    title: "Mise en page/Loader",
    component: Loader,
})

export const Default = meta.story({})
