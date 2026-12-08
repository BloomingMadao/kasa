import type { Metadata } from "next"
import Messaging from "@/app/components/Messaging/Messaging"
import { accountStorageId, getCurrentUser, getProperty } from "@/app/lib/api"
import type { Contact } from "@/app/lib/messages"

export const metadata: Metadata = {
    title: "Messagerie"
}

/**
 * Messaging page.
 * URL parameters (searchParams):
 * - ?c=host-3: the conversation to open
 * - ?property=c67ab8a7: the host of this property is added to the list (buttons of the property
 *   page: "Contacter l’hôte" → ?property= alone, no conversation open;
 *   "Envoyer un message" → ?property=…&c=host-…, the conversation with the host open)
 */
export default async function MessagingPage({ searchParams }: PageProps<"/messaging">) {
    const { c, property } = await searchParams
    const user = await getCurrentUser()
    // Mock mode (USE_MOCK=true, as in lib/api.ts): a new account starts with demo conversations.
    // Real backend: with none (it has no messaging: the user starts them with "Contacter l’hôte")
    const demo = process.env.USE_MOCK?.trim() === "true"

    // Host of the property (name and photo), for a conversation that doesn't exist yet
    let newContact: Contact | null = null
    let propertyId: string | null = null
    if (typeof property === "string") {
        const response = await getProperty(property)
        const host = response.success ? response.data.host : undefined
        // Not when the user is the host of this property: no conversation with yourself
        if (host?.id !== undefined && host.id !== user?.id) {
            newContact = { id: host.id, name: host.name ?? "Hôte", picture: host.picture ?? null }
            propertyId = property
        }
    }

    return (
        // Mobile: the block takes the whole width, down to the footer.
        // Desktop: the block centered, 40 px under the header and above the footer
        <main className="flex flex-1 flex-col lg:px-4 lg:py-10">
            <Messaging
                // id: key of the account in localStorage (a hash of its email, see app/lib/api.ts)
                me={{ id: user ? accountStorageId(user) : null, name: user?.name ?? "Vous", picture: user?.picture ?? null }}
                selectedId={typeof c === "string" ? c : null}
                newContact={newContact}
                propertyId={propertyId}
                demo={demo}
            />
        </main>
    )
}
