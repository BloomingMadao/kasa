"use client"
import { Fragment, useEffect, useMemo, useRef } from "react"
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

type MessagingProps = {
    // The logged-in user (author of the red messages)
    me: { id: number | null; name: string; picture: string | null }
    // Conversation asked in the URL (?c=host-3), null if none
    selectedId: string | null
    // Host of the property opened with "Contacter l'hôte" (?property=…), null if none
    newContact: Contact | null
}

// Messaging block (mockups): list of the conversations + the open conversation.
// - Desktop (lg:): both side by side in a 1059 × 814 block, 10 px corners, light shadow.
//   Without ?c=, the most recent conversation is open.
// - Mobile: the list alone, or the conversation alone when one is asked (?c= or ?property=).
// "use client": the conversations are in localStorage (useConversations).
export default function Messaging({ me, selectedId, newContact }: MessagingProps) {
    const { conversations, ready, sendMessage, markAsRead } = useConversations(me.id)

    // Conversation asked: ?c=…, or the one with the host of ?property=…
    const askedId = selectedId ?? (newContact ? conversationId(newContact.id) : null)
    const asked = useMemo<Conversation | null>(
        () =>
            conversations.find((conversation) => conversation.id === askedId) ??
            // First contact with this host: an empty conversation, saved with the 1st message
            (newContact && askedId === conversationId(newContact.id)
                ? { id: askedId, contact: newContact, messages: [], readAt: null }
                : null),
        [conversations, askedId, newContact]
    )
    // Desktop: without a conversation asked, the most recent one
    const active = asked ?? conversations[0] ?? null
    // Mobile: the conversation replaces the list only when one is asked
    const showConversationOnMobile = asked !== null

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

    // The new (not saved yet) conversation is shown at the top of the list
    const listed = asked && !conversations.includes(asked) ? [asked, ...conversations] : conversations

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
                {ready &&
                    (listed.length === 0 ? (
                        <p className="px-2.5 pt-5 text-grey-dark lg:px-5">Aucune conversation pour le moment.</p>
                    ) : (
                        <ul aria-label="Conversations" className="mt-[19px] flex flex-col gap-[7px] lg:mt-4 lg:overflow-y-auto lg:px-2 lg:pb-4">
                            {listed.map((conversation) => {
                                const last = conversation.messages.at(-1)
                                return (
                                    <ConversationItem
                                        key={conversation.id}
                                        href={`/messaging?c=${conversation.id}`}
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
                    <Button href="/messaging" icon="back" variant="secondary">
                        Retour
                    </Button>
                </div>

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
                                            // -my-4: 24 px above and under the line (instead of the 40 px between 2 messages)
                                            <li className="-my-4 flex items-center gap-4 text-[12.5px] leading-4 text-grey-dark lg:text-[10px] lg:leading-3">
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

                        <MessageForm onSend={(text) => sendMessage(active.contact, text)} />
                    </>
                )}
            </section>
        </div>
    )
}
