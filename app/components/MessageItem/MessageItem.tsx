import Image from "next/image"

type MessageItemProps = {
    /** Name of the author, above the bubble */
    author: string
    /** Their photo (null: grey circle) */
    picture: string | null
    /** Text of the message (line breaks kept) */
    text: string
    /** "14:04" */
    time: string
    /** ISO date, for `<time dateTime>` */
    sentAt: string
    /** sent by the logged-in user: on the right, red bubble */
    mine: boolean
}

/**
 * One message of a conversation (mockup): 28 px photo, then "Name • time" above the bubble.
 * - message of the host: on the left, white bubble with a grey-light border
 * - message of the user: on the right (flex-row-reverse), orange-dark bubble, white text
 * Mobile: text 14 px (20 px lines). Desktop (lg:): 11 px (15 px lines). Name/time: 11 px.
 * (Mockup: 10 px text on desktop, name/time 8.5 px on mobile and 7.5 px on desktop. 11 px at least: Wave warns
 * about text of 10 px or less, "Very small text")
 */
export default function MessageItem({ author, picture, text, time, sentAt, mine }: MessageItemProps) {
    return (
        <li className={`flex items-start gap-1.5 ${mine ? "flex-row-reverse" : ""}`}>
            {/* Photo: 28 px square, 5 px corners (grey-dark if none). alt="": the name is written next to it */}
            <span className="relative size-7 shrink-0 overflow-hidden rounded-[5px] bg-grey-dark">
                {picture && <Image src={picture} alt="" fill sizes="28px" className="object-cover" />}
            </span>

            <div className={`flex min-w-0 flex-col ${mine ? "items-end" : "items-start"}`}>
                <p className="flex items-center gap-1 text-[11px] leading-[14px] text-grey-dark">
                    {author}
                    {/* 3 px dot between the name and the time (decorative) */}
                    <span aria-hidden="true" className="size-[3px] rounded-full bg-grey-dark" />
                    <time dateTime={sentAt}>{time}</time>
                </p>
                {/* Bubble: 271 px wide at most, 20 px corners, 12 px inside (1 px border + 11 px).
                    whitespace-pre-wrap: the line breaks typed by the user are kept.
                    break-words: a very long word goes to the next line instead of overflowing */}
                <p
                    className={`mt-[9px] max-w-[271px] rounded-[20px] border p-[11px] text-[14px] leading-5 break-words whitespace-pre-wrap lg:text-[11px] lg:leading-[15px] ${
                        mine ? "border-orange-dark bg-orange-dark text-white" : "border-grey-light bg-white text-black"
                    }`}
                >
                    {text}
                </p>
            </div>
        </li>
    )
}
