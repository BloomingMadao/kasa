"use client"
import { useId, useState, type ReactNode } from "react"
import Icon from "@/app/components/Icon/Icon"

type CollapseProps = {
    /** Title, also the button that opens / closes the section (e.g. "Équipements") */
    title: string
    /** Content shown when the section is open */
    children: ReactNode
    /** Open when the page is displayed (default: true) */
    defaultOpen?: boolean
    /** Extra classes on the section */
    className?: string
}

/**
 * Section that opens and closes when its title is clicked (backlog: "collapse"),
 * with a smooth height animation.
 * Open by default: the mockup shows the sections open. The arrow is not in the mockup.
 */
export default function Collapse({ title, children, defaultOpen = true, className = "" }: CollapseProps) {
    const [open, setOpen] = useState(defaultOpen)
    // Links the button to the content it opens (aria-controls)
    const contentId = useId()

    return (
        <section className={className}>
            {/* The title is a <button> inside the <h2>: still a heading for screen readers,
                usable with the keyboard (Tab, then Enter or Space).
                aria-expanded: tells screen readers whether the section is open */}
            <h2 className="text-[14px] leading-5 font-medium">
                <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={contentId}
                    onClick={() => setOpen(!open)}
                    className="flex cursor-pointer items-center gap-2"
                >
                    {title}
                    {/* Down arrow when closed, up arrow when open */}
                    <span className={`flex transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? "rotate-180" : ""}`}>
                        <Icon name="chevron" color="black" />
                    </span>
                </button>
            </h2>
            {/* Height animation: a grid row that goes from 1fr (the height of the content)
                to 0fr (nothing), so no height has to be measured in JavaScript.
                inert when closed: the hidden content can't be reached with Tab
                or read by screen readers */}
            <div
                id={contentId}
                inert={!open}
                className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
            >
                {/* overflow-hidden: hides the content while the row gets smaller.
                    The space above the content must be a margin of the children
                    (e.g. mt-4 on the list): it is then hidden with them */}
                <div className="overflow-hidden">{children}</div>
            </div>
        </section>
    )
}
