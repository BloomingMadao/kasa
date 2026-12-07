import preview from "@/.storybook/preview"
import { FAVORITES_KEY, PROPERTIES } from "@/.storybook/fixtures"
import { FavoritesProvider } from "@/app/context/FavoritesContext"
import CardProperty from "./CardProperty"

// Card of a property (homepage, favorites): photo, heart, title, location, price.
// The whole card is a link to the page of the property; it rises on hover / keyboard focus.
const meta = preview.meta({
    title: "Logements/CardProperty",
    component: CardProperty,
    args: { property: PROPERTIES[0] },
    decorators: [
        // The heart reads the favorites of the user (localStorage "kasa-favorites-12")
        (Story) => (
            <FavoritesProvider userId={12}>
                <div className="w-[355px]">
                    <Story />
                </div>
            </FavoritesProvider>
        ),
    ],
    beforeEach: () => {
        localStorage.removeItem(FAVORITES_KEY)
    },
})

/** Not a favorite (grey heart) */
export const Default = meta.story({})

/** In the favorites (red heart) */
export const Favorite = meta.story({
    name: "En favori",
    beforeEach: () => {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify([PROPERTIES[0].id]))
    },
})

/** Long title: cut on 2 lines */
export const LongTitle = meta.story({
    name: "Titre long",
    args: { property: PROPERTIES[1] },
})

/** Without photo: grey background */
export const WithoutCover = meta.story({
    name: "Sans photo",
    args: { property: { ...PROPERTIES[2], cover: null } },
})
