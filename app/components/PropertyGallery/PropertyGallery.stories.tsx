import preview from "@/.storybook/preview"
import { PICTURES } from "@/.storybook/fixtures"
import PropertyGallery from "./PropertyGallery"

// Photos of a property: the big one and the thumbnails (arrows of the keyboard to change).
const meta = preview.meta({
    title: "Logements/PropertyGallery",
    component: PropertyGallery,
    args: { pictures: PICTURES, title: "Appartement cosy" },
    decorators: [
        (Story) => (
            <div className="w-[616px] max-w-full">
                <Story />
            </div>
        ),
    ],
})

/** Several photos */
export const Default = meta.story({ name: "Plusieurs photos" })

/** One photo: no thumbnails, no arrows */
export const OnePicture = meta.story({
    name: "Une seule photo",
    args: { pictures: PICTURES.slice(0, 1) },
})
