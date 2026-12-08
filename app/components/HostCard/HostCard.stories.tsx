import preview from "@/.storybook/preview"
import { HOST } from "@/.storybook/fixtures"
import HostCard from "./HostCard"

// "Votre hôte" card of the property page: photo, name, rating and the 2 contact buttons
// ("Contacter l'hôte": the messaging page; "Envoyer un message": the conversation open).
const meta = preview.meta({
    title: "Logements/HostCard",
    component: HostCard,
    args: { propertyId: "c67ab8a7", host: HOST, rating: 4.5 },
    decorators: [
        (Story) => (
            <div className="w-[344px]">
                <Story />
            </div>
        ),
    ],
})

/** With its rating (4.5 → "4,5") */
export const Default = meta.story({})

/** Property without rating: no badge */
export const WithoutRating = meta.story({
    name: "Sans note",
    args: { rating: 0 },
})

/** Unknown host */
export const UnknownHost = meta.story({
    name: "Hôte inconnu",
    args: { host: undefined, rating: 0 },
})

/** The logged-in user is the host (e.g. a property they added): no contact buttons */
export const OwnProperty = meta.story({
    name: "Hôte = utilisateur connecté",
    args: { isHost: true },
})
