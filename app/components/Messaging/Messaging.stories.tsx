import preview from "@/.storybook/preview"
import Messaging from "./Messaging"

// Messaging page: list of the conversations + the open conversation.
// The conversations are saved in localStorage ("kasa-messages-12"): at first, demo conversations.
const KEY = "kasa-messages-12"
const ME = { id: 12, name: "Léa Propriétaire", picture: null }
const NEW_HOST = { id: 13, name: "Sophie Durand", picture: null }

const meta = preview.meta({
    title: "Messagerie/Messaging",
    component: Messaging,
    args: { me: ME, selectedId: null, newContact: null, propertyId: null },
    parameters: { layout: "fullscreen" },
    globals: { viewport: { value: "kasaDesktop" } },
    decorators: [
        // Like the page: centered, 40 px above and under it on desktop
        (Story) => (
            <main className="flex min-h-dvh flex-col lg:px-4 lg:py-10">
                <Story />
            </main>
        ),
    ],
    // Each story starts with the demo conversations (what a story sent is forgotten)
    beforeEach: () => {
        localStorage.removeItem(KEY)
    },
})

/** Desktop, header link: the most recent conversation is open */
export const Default = meta.story({ name: "Ordinateur" })

/** "Contacter l'hôte": the host at the top of the list, no conversation open */
export const ContactHost = meta.story({
    name: "Contacter l'hôte",
    args: { newContact: NEW_HOST, propertyId: "de7a0001" },
})

/** "Envoyer un message": the conversation with the host open, empty */
export const SendMessage = meta.story({
    name: "Envoyer un message",
    args: { newContact: NEW_HOST, propertyId: "de7a0001", selectedId: "host-13" },
})

/** Mobile: the list alone */
export const MobileList = meta.story({
    name: "Mobile (liste)",
    globals: { viewport: { value: "kasaMobile" } },
})

/** Mobile: a conversation alone (?c=host-1), "Retour" goes back to the list */
export const MobileConversation = meta.story({
    name: "Mobile (conversation)",
    args: { selectedId: "host-1" },
    globals: { viewport: { value: "kasaMobile" } },
})
