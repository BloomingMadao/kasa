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
 * Text saved → conversations. Nothing saved yet: the demo conversations.
 * An empty list if the text isn't valid (e.g. edited by hand in the DevTools)
 */
function parseConversations(raw: string | null): Conversation[] {
    if (raw === null) return demoConversations()
    try {
        const value: unknown = JSON.parse(raw)
        return Array.isArray(value) ? (value as Conversation[]) : []
    } catch {
        return []
    }
}

/**
 * Conversations of the logged-in user, saved in localStorage (one list per account:
 * "kasa-messages-12" for the user 12).
 * - conversations: the most recent first
 * - ready: false on the server and during hydration (localStorage not read yet)
 * - sendMessage(contact, text): adds a message (and creates the conversation the 1st time)
 * - markAsRead(id): the conversation is no longer "unread"
 *
 * @param userId - id of the logged-in user (null: nothing is saved)
 * @returns conversations, ready, sendMessage and markAsRead
 */
export function useConversations(userId: number | null) {
    const [raw, setRaw] = useStoredValue(userId === null ? "kasa-messages" : `kasa-messages-${userId}`)

    const conversations = useMemo(
        () => (raw === undefined ? [] : sortConversations(parseConversations(raw))),
        [raw]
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
