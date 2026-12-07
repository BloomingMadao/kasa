import preview from "@/.storybook/preview"
import { HOST } from "@/.storybook/fixtures"
import MessageItem from "./MessageItem"

// One message of a conversation: photo, "Name • time" and the bubble.
const meta = preview.meta({
    title: "Messagerie/MessageItem",
    component: MessageItem,
    args: {
        author: HOST.name,
        picture: HOST.picture,
        text: "Bonjour ! Oui, il est libre à ces dates. Vous serez combien ?",
        time: "11:04",
        sentAt: "2026-12-05T10:04:00.000Z",
        mine: false,
    },
    decorators: [
        // MessageItem is a <li>: shown in the list of messages, on its orange-light background
        (Story) => (
            <ol className="flex w-[560px] max-w-full flex-col bg-orange-light p-10">
                <Story />
            </ol>
        ),
    ],
})

/** Message of the host: on the left, white bubble */
export const FromHost = meta.story({ name: "De l'hôte" })

/** Message of the user: on the right, red bubble */
export const Mine = meta.story({
    name: "De l'utilisateur",
    args: { author: "Léa Propriétaire", picture: null, text: "Nous serons deux. Est-il possible d'arriver vers 18 h ?", mine: true },
})
