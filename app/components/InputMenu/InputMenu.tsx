"use client"

import type { ReactNode } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

type InputMenuProps = {
    children: ReactNode
    href: string
    variant?: "default" | "secondary" | "mobile"
}

// Classes defined in globals.css (@layer components)
const VariantClasses = {
    default: "InputMenu",
    secondary: "InputMenu-secondary",
    // Full-width row of the mobile menu (MobileNav)
    mobile: "InputMenu-mobile"
}

// True when the link leads to the current page (or to one of its sub-pages:
// /messaging/12 keeps "Messagerie" active). "/" only matches the home page itself.
function isCurrentPage(pathname: string, href: string) {
    if (href === "/") return pathname === "/"
    return pathname === href || pathname.startsWith(`${href}/`)
}

// "use client": usePathname() (the current URL) only works in a client component.
export default function InputMenu({
    children,
    href,
    variant = "default",
}: InputMenuProps){
    const pathname = usePathname()

    return (
        <Link
            href={href}
            className={VariantClasses[variant]}
            // aria-current="page": screen readers announce "current page",
            // and globals.css styles the link with [aria-current="page"]
            aria-current={isCurrentPage(pathname, href) ? "page" : undefined}
        >
            {children}
        </Link>
    )
}