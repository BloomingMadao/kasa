import preview from "@/.storybook/preview"
import { FAVORITES_KEY, PROPERTIES } from "@/.storybook/fixtures"
import { FavoritesProvider } from "@/app/context/FavoritesContext"
import FavoritesList from "./FavoritesList"

// "Vos favoris" page: the cards of the favorite properties (a heart unchecked removes its card).
const meta = preview.meta({
    title: "Logements/FavoritesList",
    component: FavoritesList,
    args: { properties: PROPERTIES },
    parameters: { layout: "padded" },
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

/** 2 favorites */
export const WithFavorites = meta.story({
    name: "Avec favoris",
    beforeEach: () => {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify([PROPERTIES[0].id, PROPERTIES[2].id]))
    },
})

/** No favorite yet: message and link to the properties */
export const Empty = meta.story({ name: "Aucun favori" })
