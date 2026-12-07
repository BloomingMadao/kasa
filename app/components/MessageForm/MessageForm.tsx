"use client"
import { useId, useState, type FormEvent, type KeyboardEvent } from "react"
import Button from "@/app/components/Button/Button"

type MessageFormProps = {
    /** Called with the text (spaces around removed) when the message is sent */
    onSend: (text: string) => void
}

/**
 * Field to write a message, at the bottom of the conversation (mockup):
 * white band with a 1 px grey-light line on top, white field with a 1 px grey-light border,
 * 10 px corners, red send button (Button "icône seule", 32 px) at the bottom right.
 * Mobile: one-line field (44 px high), button centered on the right.
 * Desktop (lg:): 95 px high field, button at the bottom right.
 */
export default function MessageForm({ onSend }: MessageFormProps) {
    const [text, setText] = useState("")
    const fieldId = useId()

    function send() {
        const message = text.trim()
        if (!message) return
        onSend(message)
        setText("")
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()
        send()
    }

    // Enter sends the message, Shift + Enter goes to the next line
    function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault()
            send()
        }
    }

    return (
        <form onSubmit={handleSubmit} className="border-t border-grey-light bg-white px-[30px] pt-5 pb-[21px] lg:px-[31px]">
            {/* focus-within: grey-dark border while the field has the focus (not in the mockup:
                the field has no outline, the border shows where the keyboard is) */}
            <div className="relative h-11 rounded-[10px] border border-grey-light bg-white focus-within:border-grey-dark lg:h-[95px]">
                {/* sr-only label: read by screen readers (the placeholder disappears when typing) */}
                <label htmlFor={fieldId} className="sr-only">
                    Votre message
                </label>
                <textarea
                    id={fieldId}
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    onKeyDown={handleKeyDown}
                    rows={1}
                    placeholder="Envoyer un message"
                    className="block size-full resize-none rounded-[10px] bg-transparent py-[13px] pr-12 pl-[15px] text-[12px] leading-4 placeholder:text-grey-dark focus:outline-none lg:pt-[15px]"
                />
                <Button
                    type="submit"
                    icon="send"
                    aria-label="Envoyer le message"
                    className="absolute top-1/2 right-2 -translate-y-1/2 lg:top-auto lg:right-3 lg:bottom-[7px] lg:translate-y-0"
                />
            </div>
        </form>
    )
}
