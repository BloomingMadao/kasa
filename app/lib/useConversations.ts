"use client"
import { useCallback, useMemo } from "react"
import { useStoredValue } from "@/app/lib/useStoredValue"
import {
    conversationId,
    demoConversations,
    newMessageId,
    sortConversations,
    type ChatMessage,
    type Contact,
    type Conversation,
} from "@/app/lib/messages"

/**
 * Text saved → conversations. Nothing saved yet: the demo conversations in mock mode,
 * none with the real backend (a new account starts with an empty messaging).
 * An empty list if the text isn't valid (e.g. edited by hand in the DevTools)
 */
function parseConversations(raw: string | null, demo: boolean): Conversation[] {
    if (raw === null) return demo ? demoConversations() : []
    try {
        const value: unknown = JSON.parse(raw)
        return Array.isArray(value) ? (value as Conversation[]) : []
    } catch {
        return []
    }
}

/**
 * Conversations of the logged-in user, saved in localStorage (one list per account:
 * "kasa-messages-<key of the account>", see accountStorageId in app/lib/api.ts).
 * - conversations: the most recent first
 * - ready: false on the server and during hydration (localStorage not read yet)
 * - sendMessage(contact, text): adds a message (and creates the conversation the 1st time)
 * - markAsRead(id): the conversation is no longer "unread"
 *
 * @param userId - key of the logged-in account, accountStorageId(user) (null: nothing is saved)
 * @param demo - true in mock mode: an account with nothing saved yet gets the demo conversations.
 *   false with the real backend: it starts with none
 * @returns conversations, ready, sendMessage and markAsRead
 */
export function useConversations(userId: number | string | null, demo: boolean) {
    const [raw, setRaw] = useStoredValue(userId === null ? "kasa-messages" : `kasa-messages-${userId}`)

    const conversations = useMemo(
        () => (raw === undefined ? [] : sortConversations(parseConversations(raw, demo))),
        [raw, demo]
    )

    const save = useCallback((next: Conversation[]) => setRaw(JSON.stringify(next)), [setRaw])

    const sendMessage = useCallback(
        (contact: Contact, text: string) => {
            const message: ChatMessage = { id: newMessageId(), fromMe: true, text, sentAt: new Date().toISOString() }
            const id = conversationId(contact.id)
            const existing = conversations.some((conversation) => conversation.id === id)
            save(
                existing
                    ? conversations.map((conversation) =>
                          conversation.id === id
                              ? { ...conversation, messages: [...conversation.messages, message], readAt: message.sentAt }
                              : conversation
                      )
                    : [{ id, contact, messages: [message], readAt: message.sentAt }, ...conversations]
            )
        },
        [conversations, save]
    )

    const markAsRead = useCallback(
        (id: string) => {
            save(
                conversations.map((conversation) =>
                    conversation.id === id ? { ...conversation, readAt: new Date().toISOString() } : conversation
                )
            )
        },
        [conversations, save]
    )

    return { conversations, ready: raw !== undefined, sendMessage, markAsRead }
}
