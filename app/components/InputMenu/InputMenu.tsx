"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

type BaseProps = {
    /** Text of the link */
    children: ReactNode
    /** Look: "default" (desktop menu), "secondary" (red), "logout", "mobile", "mobile-logout" */
    variant?: "default" | "secondary" | "logout" | "mobile" | "mobile-logout"
}

/** Link to a page (href)... */
type LinkMenuProps = BaseProps & {
    /** Page opened by the link */
    href: string
    /** No action with href */
    action?: undefined
}

/**
 * ...or button that runs a Server Action (action), e.g. "Se déconnecter": action={logout}.
 * Logging out changes something on the server (the session cookies are deleted):
 * that's the job of a form button, not of a link (a link only opens a page).
 */
type ActionMenuProps = BaseProps & {
    /** Server Action run by the button (e.g. logout) */
    action: (formData: FormData) => void | Promise<void>
    /** No href with action */
    href?: undefined
}

type InputMenuProps = LinkMenuProps | ActionMenuProps

/** Classes defined in globals.css (@layer components) */
const VariantClasses = {
    default: "InputMenu",
    secondary: "InputMenu-secondary",
    // "Se déconnecter" in the desktop Header: like default, but grey-dark
    logout: "InputMenu InputMenu-logout",
    // Full-width row of the mobile menu (MobileNav)
    mobile: "InputMenu-mobile",
    // "Se déconnecter" in the mobile menu: same row, but grey-dark
    "mobile-logout": "InputMenu-mobile InputMenu-logout",
}

/**
 * True when the link leads to the current page (or to one of its sub-pages:
 * /messaging/12 keeps "Messagerie" active). "/" only matches the home page itself.
 */
function isCurrentPage(pathname: string, href: string) {
    if (href === "/") return pathname === "/"
    return pathname === href || pathname.startsWith(`${href}/`)
}

/**
 * "use client": usePathname() (the current URL) only works in a client component.
 * (A Server Component like Header can still give it a Server Action: action={logout})
 */
export default function InputMenu(props: InputMenuProps){
    const pathname = usePathname()
    const className = VariantClasses[props.variant ?? "default"]

    if (props.action) {
        return (
            // <form action={...}>: a click on the button runs the Server Action
            // (it even works before the page's JavaScript has loaded).
            // flex: the form doesn't add any space around the button
            <form action={props.action} className="flex">
                <button type="submit" className={className}>
                    {props.children}
                </button>
            </form>
        )
    }

    return (
        <Link
            href={props.href}
            className={className}
            // aria-current="page": screen readers announce "current page",
            // and globals.css styles the link with [aria-current="page"]
            aria-current={isCurrentPage(pathname, props.href) ? "page" : undefined}
        >
            {props.children}
        </Link>
    )
}
