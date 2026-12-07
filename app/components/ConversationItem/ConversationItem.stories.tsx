import preview from "@/.storybook/preview"
import { HOST } from "@/.storybook/fixtures"
import ConversationItem from "./ConversationItem"

// One conversation of the list of the messaging page (the whole row is a link).
const meta = preview.meta({
    title: "Messagerie/ConversationItem",
    component: ConversationItem,
    args: {
        href: "/messaging?c=host-1",
        name: HOST.name,
        picture: HOST.picture,
        preview: "Parfait, 18 h me convient. Je vous enverrai le code de la boîte à clés la veille.",
        date: "09:41",
        unread: false,
        selected: false,
    },
    decorators: [
        // ConversationItem is a <li>: shown in a list, 375 px wide like in the mockup
        (Story) => (
            <ul className="w-[375px] bg-white p-2">
                <Story />
            </ul>
        ),
    ],
})

/** Read */
export const Read = meta.story({ name: "Lue" })

/** Unread: red dot ("Non lu" for screen readers) */
export const Unread = meta.story({ name: "Non lue", args: { unread: true } })

/** Open conversation: orange-light background (aria-current) */
export const Selected = meta.story({ name: "Ouverte", args: { selected: true } })

/** First contact with a host ("Contacter l'hôte"): no message yet */
export const NewConversation = meta.story({
    name: "Nouvelle conversation",
    args: { preview: "Nouvelle conversation", date: "", picture: null },
})
