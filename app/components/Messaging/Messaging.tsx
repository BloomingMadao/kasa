"use client"
import { Fragment, useEffect, useMemo, useRef, useState } from "react"
import Alert from "@/app/components/Alert/Alert"
import Button from "@/app/components/Button/Button"
import ConversationItem from "@/app/components/ConversationItem/ConversationItem"
import MessageForm from "@/app/components/MessageForm/MessageForm"
import MessageItem from "@/app/components/MessageItem/MessageItem"
import {
    conversationId,
    formatDay,
    formatListDate,
    formatTime,
    isSameDay,
    isUnread,
    type Contact,
    type Conversation,
} from "@/app/lib/messages"
import { useConversations } from "@/app/lib/useConversations"

/** "Message envoyé" disappears after 5 s (or with its cross) */
export const SENT_ALERT_DURATION = 5000

type MessagingProps = {
    /**
     * The logged-in user (author of the red messages).
     * id: key of the account in localStorage, accountStorageId(user) (app/lib/api.ts)
     */
    me: { id: number | string | null; name: string; picture: string | null }
    /** Conversation asked in the URL (?c=host-3), null if none */
    selectedId: string | null
    /**
     * Host of the property of ?property=… (buttons of the property page), null if none:
     * added at the top of the list if there is no conversation with them yet
     */
    newContact: Contact | null
    /**
     * Id of that property (?property=…), kept in the links of the page: without it, the new
     * conversation (saved only with its 1st message) would disappear from the list
     */
    propertyId: string | null
    /**
     * true in mock mode (USE_MOCK=true): an account with nothing saved yet starts with the
     * demo conversations. false with the real backend: it starts with none
     */
    demo: boolean
}

/**
 * Messaging block (mockups): list of the conversations + the open conversation.
 * - Desktop (lg:): both side by side in a 1059 × 814 block, 10 px corners, light shadow.
 *   Without ?c=, the most recent conversation is open. Except after "Contacter l’hôte"
 *   (?property= without ?c=): none, "Veuillez sélectionner une conversation" (not in the mockup).
 * - Mobile: the list alone, or the conversation alone when one is asked (?c=).
 * - No conversation yet (new account, real backend): a text explains how to write to a host
 *   (not in the mockup).
 * "use client": the conversations are in localStorage (useConversations).
 */
export default function Messaging({ me, selectedId, newContact, propertyId, demo }: MessagingProps) {
    const { conversations, ready, sendMessage, markAsRead } = useConversations(me.id, demo)

    // First contact with the host of ?property=: an empty conversation at the top of the list,
    // saved with its 1st message (none if there is already a conversation with this host)
    const draft = useMemo<Conversation | null>(() => {
        if (!newContact) return null
        const id = conversationId(newContact.id)
        return conversations.some((conversation) => conversation.id === id)
            ? null
            : { id, contact: newContact, messages: [], readAt: null }
    }, [conversations, newContact])
    const listed = draft ? [draft, ...conversations] : conversations

    // Conversation asked in the URL: ?c=… ("Envoyer un message" opens the one with the host)
    const asked = listed.find((conversation) => conversation.id === selectedId) ?? null
    // Desktop: without a conversation asked, the most recent one.
    // "Contacter l’hôte" (?property= without ?c=): none, the user chooses in the list
    const active = asked ?? (newContact ? null : (conversations[0] ?? null))
    // Mobile: the conversation replaces the list only when one is asked
    const showConversationOnMobile = asked !== null

    /** Address of the page with ?c= (open a conversation), ?property= kept (see propertyId) */
    function messagingUrl(conversation?: string) {
        const params = new URLSearchParams()
        if (propertyId) params.set("property", propertyId)
        if (conversation) params.set("c", conversation)
        const query = params.toString()
        return query ? `/messaging?${query}` : "/messaging"
    }

    // The open conversation is read (on mobile, only if it is the one shown)
    const activeId = active?.id
    const activeUnread = active !== null && isUnread(active)
    useEffect(() => {
        if (!activeId || !activeUnread) return
        if (showConversationOnMobile || window.matchMedia("(min-width: 1024px)").matches) markAsRead(activeId)
    }, [activeId, activeUnread, showConversationOnMobile, markAsRead])

    // Desktop: the messages scroll inside the block: show the last one
    // (when a conversation opens, and after each new message)
    const messagesRef = useRef<HTMLOListElement>(null)
    const messageCount = active?.messages.length ?? 0
    useEffect(() => {
        const list = messagesRef.current
        if (list) list.scrollTop = list.scrollHeight
    }, [activeId, messageCount])

    // Green "Message envoyé" after a sending (not in the mockup), under the messages of this
    // conversation. key: each sending shows a new alert (announced again by screen readers)
    const [sent, setSent] = useState<{ conversationId: string; key: number } | null>(null)
    useEffect(() => {
        if (!sent) return
        const timer = setTimeout(() => setSent(null), SENT_ALERT_DURATION)
        return () => clearTimeout(timer)
    }, [sent])

    return (
        <div className="flex flex-1 bg-white lg:mx-auto lg:h-[814px] lg:w-full lg:max-w-[1059px] lg:flex-none lg:overflow-hidden lg:rounded-[10px] lg:shadow-[0px_4px_14px_3px_#0000000D]">
            {/* ---- List of the conversations (mobile: hidden when a conversation is shown) ---- */}
            <section
                aria-labelledby="messages-title"
                className={`flex w-full flex-col lg:w-[375px] lg:shrink-0 lg:border-r lg:border-grey-light ${showConversationOnMobile ? "max-lg:hidden" : ""}`}
            >
                <div className="px-2 pt-10 lg:px-[17px] lg:pt-[27px]">
                    <Button href="/homepage" icon="back" variant="secondary">
                        Retour
                    </Button>
                </div>
                {/* Inter 32 px regular, black (the h1 of globals.css is red, bold) */}
                <h1 id="messages-title" className="mt-5 px-2.5 text-[32px] leading-[46px] font-normal text-black lg:mt-[23px] lg:px-5">
                    Messages
                </h1>

                {/* Mobile: the whole width. Desktop: 8 px from the edges, scrolls if the list is long */}
                {/* No conversation: how to start one (not in the mockup) */}
                {ready &&
                    (listed.length === 0 ? (
                        <div className="flex flex-col gap-2 px-2.5 pt-5 text-grey-dark lg:px-5">
                            <p>Aucune conversation pour le moment.</p>
                            <p>{"Pour écrire à un hôte, ouvrez la page d’un logement et cliquez sur «\u00a0Contacter l’hôte\u00a0»."}</p>
                        </div>
                    ) : (
                        <ul aria-label="Conversations" className="mt-[19px] flex flex-col gap-[7px] lg:mt-4 lg:overflow-y-auto lg:px-2 lg:pb-4">
                            {listed.map((conversation) => {
                                const last = conversation.messages.at(-1)
                                return (
                                    <ConversationItem
                                        key={conversation.id}
                                        href={messagingUrl(conversation.id)}
                                        name={conversation.contact.name}
                                        picture={conversation.contact.picture}
                                        preview={last?.text ?? "Nouvelle conversation"}
                                        date={last ? formatListDate(last.sentAt) : ""}
                                        unread={isUnread(conversation)}
                                        selected={conversation.id === active?.id}
                                    />
                                )
                            })}
                        </ul>
                    ))}
            </section>

            {/* ---- Open conversation (mobile: shown only when one is asked) ---- */}
            <section
                aria-label={active ? `Conversation avec ${active.contact.name}` : "Conversation"}
                className={`flex min-w-0 flex-1 flex-col ${showConversationOnMobile ? "" : "max-lg:hidden"}`}
            >
                {/* Mobile, conversation shown: the list (and its h1 "Messages") is hidden, so the page
                    would have no h1. This one is only for screen readers (sr-only: invisible, as in
                    the mockup), and removed on desktop (lg:hidden) where the h1 "Messages" is shown */}
                {showConversationOnMobile && (
                    <h1 className="sr-only lg:hidden">
                        {active ? `Conversation avec ${active.contact.name}` : "Conversation"}
                    </h1>
                )}

                {/* Mobile only: back to the list */}
                <div className="bg-white px-2 py-4 lg:hidden">
                    <Button href={messagingUrl()} icon="back" variant="secondary">
                        Retour
                    </Button>
                </div>

                {/* No conversation open (desktop, after "Contacter l’hôte"): the user chooses one.
                    Same orange-light background as the messages, text centered (not in the mockup).
                    No conversation at all: the background alone (the text is in the list) */}
                {ready && !active && (
                    <div className="flex flex-1 items-center justify-center bg-orange-light px-4 text-center text-grey-dark">
                        {listed.length > 0 && <p>Veuillez sélectionner une conversation</p>}
                    </div>
                )}

                {ready && active && (
                    <>
                        {/* orange-light background. Mobile: 8 px on the sides, the page scrolls.
                            Desktop: 42 px on the sides, the messages scroll inside the block */}
                        <ol
                            ref={messagesRef}
                            className="flex flex-1 flex-col gap-10 bg-orange-light px-2 py-10 lg:overflow-y-auto lg:px-[42px]"
                        >
                            {active.messages.length === 0 && (
                                <li className="text-center text-grey-dark">
                                    Écrivez votre premier message à {active.contact.name}.
                                </li>
                            )}
                            {active.messages.map((message, index) => {
                                const previous = active.messages[index - 1]
                                // A new day after the previous message: the date between them (mockup)
                                const newDay = previous && !isSameDay(new Date(previous.sentAt), new Date(message.sentAt))
                                return (
                                    <Fragment key={message.id}>
                                        {newDay && (
                                            // -my-4: 24 px above and under the line (instead of the 40 px between 2 messages).
                                            // Desktop: 11 px (10 px in the mockup: Wave warns about text of 10 px or less)
                                            <li className="-my-4 flex items-center gap-4 text-[12.5px] leading-4 text-grey-dark lg:text-[11px] lg:leading-[14px]">
                                                <span aria-hidden="true" className="h-px flex-1 bg-grey-dark/40" />
                                                <time dateTime={message.sentAt}>{formatDay(message.sentAt)}</time>
                                                <span aria-hidden="true" className="h-px flex-1 bg-grey-dark/40" />
                                            </li>
                                        )}
                                        <MessageItem
                                            author={message.fromMe ? me.name : active.contact.name}
                                            picture={message.fromMe ? me.picture : active.contact.picture}
                                            text={message.text}
                                            time={formatTime(message.sentAt)}
                                            sentAt={message.sentAt}
                                            mine={message.fromMe}
                                        />
                                    </Fragment>
                                )
                            })}
                        </ol>

                        {/* Same orange-light background as the messages, same side margins */}
                        {sent?.conversationId === active.id && (
                            <div className="bg-orange-light px-2 pb-4 lg:px-[42px]">
                                <Alert
                                    key={sent.key}
                                    variant="success"
                                    message="Message envoyé"
                                    onClose={() => setSent(null)}
                                />
                            </div>
                        )}

                        <MessageForm
                            onSend={(text) => {
                                sendMessage(active.contact, text)
                                setSent({ conversationId: active.id, key: Date.now() })
                            }}
                        />
                    </>
                )}
            </section>
        </div>
    )
}
