import preview from "@/.storybook/preview"
import { HOST } from "@/.storybook/fixtures"
import { spyOn } from "storybook/test"
import ImageField from "./ImageField"

// Image field of the "Ajouter une propriété" form: the image is sent to /api/upload as soon as
// it is chosen (preview + name in the field, "×" to remove it).
// In Storybook there is no server: the answer of /api/upload is faked (fetch).
const meta = preview.meta({
    title: "Formulaires/ImageField",
    component: ImageField,
    args: {
        label: "Image de couverture",
        name: "cover",
        purpose: "property-cover",
        chooseLabel: "Choisir l’image de couverture",
    },
    decorators: [
        (Story) => (
            <div className="w-[416px]">
                <Story />
            </div>
        ),
    ],
    beforeEach: () => {
        const upload = spyOn(window, "fetch").mockImplementation(async () =>
            Response.json({ url: "/uploads/1796476764777-17f7e4d3.jpg" }, { status: 201 })
        )
        return () => upload.mockRestore()
    },
})

/** One image ("Image de couverture"): click "+" and choose an image */
export const Cover = meta.story({ name: "Une image" })

/** Several images ("Image du logement"), up to 10, "+Ajouter une image" under them */
export const Pictures = meta.story({
    name: "Plusieurs images",
    args: {
        label: "Image du logement",
        name: "pictures",
        purpose: "property-picture",
        max: 10,
        chooseLabel: "Choisir des images du logement",
        addText: "+Ajouter une image",
    },
})

/** Image already there: the photo of the account in "Photo de profil" */
export const WithImage = meta.story({
    name: "Image déjà là",
    args: {
        label: "Photo de profil",
        name: "hostPicture",
        purpose: "user-picture",
        chooseLabel: "Choisir la photo de profil",
        initial: { url: HOST.picture, name: "profile-picture-12.jpg" },
    },
})
