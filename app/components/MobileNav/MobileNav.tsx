"use client"

import { useRef, useState, type MouseEvent } from "react"
import Image from "next/image"
import Link from "next/link"
import Icon from "@/app/components/Icon/Icon"
import InputMenu from "@/app/components/InputMenu/InputMenu"
import { logout } from "@/app/lib/actions"
import Logo from "@/public/image/logo-kasa-picto.svg"

const LINKS = [
    { href: "/homepage", label: "Accueil" },
    { href: "/about", label: "À propos" },
    { href: "/messaging", label: "Messagerie" },
    { href: "/favorites", label: "Favoris" },
]

type MobileNavProps = {
    /** false: a visitor without an account (only possible on /about, the public page) */
    loggedIn: boolean
}

/**
 * Header on phones and tablets (below lg = 1024 px; the desktop Header takes over above).
 * Mockup: 390 px wide screen. Closed: logo + menu icon. Open: full-screen menu.
 */
export default function MobileNav({ loggedIn }: MobileNavProps){
    const dialogRef = useRef<HTMLDialogElement>(null)
    // Only for aria-expanded on the menu button
    const [isOpen, setIsOpen] = useState(false)

    function openMenu() {
        // showModal(): the browser keeps the focus inside the menu, closes it with Escape,
        // makes the page behind inert and gives the focus back to this button when it closes
        dialogRef.current?.showModal()
        setIsOpen(true)
    }

    function closeMenu() {
        dialogRef.current?.close()
    }

    // A click on any link of the menu closes it (event delegation: one handler for all links)
    function closeOnLinkClick(event: MouseEvent<HTMLElement>) {
        if ((event.target as HTMLElement).closest("a")) closeMenu()
    }

    return (
        <header className="lg:hidden">
            {/* Closed: 86 px high bar, logo left, menu icon right */}
            <div className="flex h-[86px] items-center justify-between bg-white pr-[17px] pl-4">
                <Image src={Logo} alt="Kasa" loading="eager" />
                <button
                    type="button"
                    onClick={openMenu}
                    aria-label="Ouvrir le menu"
                    aria-expanded={isOpen}
                    aria-controls="mobile-menu"
                    className="flex size-11 cursor-pointer items-center justify-center"
                >
                    <Icon name="menu" color="grey-dark" width={29} height={20} />
                </button>
            </div>

            {/* Open: full-screen menu. onClose also runs when Escape closes it */}
            <dialog
                ref={dialogRef}
                id="mobile-menu"
                aria-label="Menu"
                onClose={() => setIsOpen(false)}
                className="mobile-menu m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto border-0 bg-white p-0"
            >
                <div className="flex h-[81px] items-start justify-between pr-[17px] pt-4 pl-4">
                    <Image src={Logo} alt="Kasa" />
                    <button
                        type="button"
                        onClick={closeMenu}
                        aria-label="Fermer le menu"
                        className="mt-px flex size-11 cursor-pointer items-center justify-center"
                    >
                        <Icon name="close" color="black" width={26} height={26} />
                    </button>
                </div>

                <nav aria-label="Menu principal" className="px-4" onClick={closeOnLinkClick}>
                    {/* 90 px per row, 0.5 px grey-light line between rows */}
                    <ul>
                        {LINKS.map(({ href, label }) => (
                            <li key={href} className="border-b-[0.5px] border-grey-light last:border-b-0">
                                <InputMenu href={href} variant="mobile">{label}</InputMenu>
                            </li>
                        ))}
                        {/* Not in the mockup: one more row like the links above, in grey-dark (variant "mobile-logout").
                            Logged in: a button that runs the Server Action logout (deletes the session, goes to /login).
                            Visitor (on /about): a link to the login page, same look */}
                        <li>
                            {loggedIn ? (
                                <InputMenu action={logout} variant="mobile-logout">Se déconnecter</InputMenu>
                            ) : (
                                <InputMenu href="/login" variant="mobile-logout">Se connecter</InputMenu>
                            )}
                        </li>
                    </ul>
                    <Link href="/property/add" className="button mt-3">Ajouter un logement</Link>
                </nav>
            </dialog>
        </header>
    )
}