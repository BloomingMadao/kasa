import preview from "@/.storybook/preview"
import { FAVORITES_KEY } from "@/.storybook/fixtures"
import { FavoritesProvider } from "@/app/context/FavoritesContext"
import FavoriteButton from "./FavoriteButton"

// Heart of a property: adds it to the favorites (saved in localStorage, one list per account).
// aria-pressed: screen readers say if it is pressed.
const meta = preview.meta({
    title: "Logements/FavoriteButton",
    component: FavoriteButton,
    args: { propertyId: "c67ab8a7", propertyTitle: "Appartement cosy" },
    decorators: [
        (Story) => (
            <FavoritesProvider userId={12}>
                <Story />
            </FavoritesProvider>
        ),
    ],
    beforeEach: () => {
        localStorage.removeItem(FAVORITES_KEY)
    },
})

/** Not a favorite: grey background. A click turns it red */
export const Off = meta.story({ name: "Pas en favori" })

/** In the favorites: red background */
export const On = meta.story({
    name: "En favori",
    beforeEach: () => {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(["c67ab8a7"]))
    },
})
