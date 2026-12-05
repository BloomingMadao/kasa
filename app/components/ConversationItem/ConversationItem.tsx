import Image from "next/image"
import Link from "next/link"

type ConversationItemProps = {
    href: string
    name: string
    picture: string | null
    preview: string // text of the last message (cut with "…" if too long)
    date: string // "14:04", "Hier" or "28/11"
    unread: boolean
    selected: boolean
}

// One conversation of the list (mockup: 60 px high, 1 px grey-light line under it,
// 7 px between 2 conversations). The whole row is a link that opens the conversation.
export default function ConversationItem({ href, name, picture, preview, date, unread, selected }: ConversationItemProps) {
    return (
        <li className="border-b border-grey-light">
            {/* Selected: orange-light background (hover too).
                text-black + hover:font-normal: links are red-main and get bold on hover (globals.css).
                aria-current: screen readers announce the open conversation */}
            <Link
                href={href}
                aria-current={selected ? "true" : undefined}
                className={`flex items-center gap-5 px-2.5 pt-2 pb-[7px] text-black transition-colors hover:bg-orange-light hover:font-normal ${selected ? "bg-orange-light" : ""}`}
            >
                {/* Photo: 45 px square, 5 px corners (grey-light if none). alt="": the name is next to it */}
                <span className="relative size-[45px] shrink-0 overflow-hidden rounded-[5px] bg-grey-light">
                    {picture && <Image src={picture} alt="" fill sizes="45px" className="object-cover" />}
                </span>

                {/* Name (Inter 14 px medium) and last message (10 px grey-dark, one line) */}
                <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[14px] leading-5 font-medium">{name}</span>
                    <span className="mt-1 truncate text-[10px] leading-3 text-grey-dark">{preview}</span>
                </span>

                {/* Date (10 px grey-dark) and, if unread, a 6 px red-main dot 13 px under it.
                    Without the dot, the date is centered vertically (mockup) */}
                <span className="flex shrink-0 flex-col items-end gap-[13px] self-stretch justify-center">
                    <span className="text-[10px] leading-3 text-grey-dark">{date}</span>
                    {unread && (
                        <span className="size-1.5 rounded-full bg-red-main">
                            <span className="sr-only">Non lu</span>
                        </span>
                    )}
                </span>
            </Link>
        </li>
    )
}
