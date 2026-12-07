import Image from "next/image"
import InputMenu from "@/app/components/InputMenu/InputMenu"
import Icon from "@/app/components/Icon/Icon"
import MobileNav from "@/app/components/MobileNav/MobileNav"
import { logout } from "@/app/lib/actions"
import Logo from "@/public/image/logo-kasa-full.svg"

type HeaderProps = {
    /** false: a visitor without an account (only possible on /about, the public page) */
    loggedIn: boolean
}

/**
 * Header of the pages on desktop (1024 px and more), white bar 1006 px wide (mockup):
 * menu, logo, "+Ajouter un logement", favorites, messaging, log out (or "Se connecter").
 * Under 1024 px, MobileNav takes its place (both are in the page, CSS shows one).
 */
export default function Header({ loggedIn }: HeaderProps){
    return(
        <>
            {/* Phones and tablets: MobileNav. From lg (1024 px): the desktop header below */}
            <MobileNav loggedIn={loggedIn} />

            {/* Mockup (1440 px page): a 782 px wide card, centered, 40 px from the top.
                Content starts 100 px from the left edge (px-[100px]), like in Figma.
                max-w-[922px]: "Se déconnecter" is not in the mockup and the 782 px were already full:
                782 px + 140 px for it (38 px gap + its text). A fixed width (not w-fit): when a link
                becomes bold on hover, the card keeps its size and doesn't move.
                *:shrink-0: its 3 children (nav, logo, nav) never shrink. "Se déconnecter" in bold is 2 px
                wider: it takes them from the right padding, instead of squeezing and moving the other items */}
            <header className="mx-auto mt-10 hidden w-full max-w-[922px] items-center gap-[50px] rounded-[10px] bg-white px-[100px] py-2 shadow-[0_4px_4px_rgba(0,0,0,0.05)] *:shrink-0 lg:flex">
                <nav aria-label="Menu principal" className="flex gap-7">
                    <InputMenu href="/homepage">Accueil</InputMenu>
                    <InputMenu href="/about">À propos</InputMenu>
                </nav>

                <Image src={Logo} alt="Kasa" loading="eager" className="h-10 w-auto" />

                <nav aria-label="Mon espace" className="flex items-center gap-[38px]">
                    <InputMenu href="/property/add" variant="secondary">
                        <span aria-hidden="true">+</span>Ajouter un logement
                    </InputMenu>
                    <div className="flex items-center gap-2.5">
                        {/* Icon-only link: the .sr-only text gives the link its name (read aloud, but invisible).
                            p-1.5 -m-1.5: larger clickable area (the icon is only 11 px)
                            without changing the mockup's spacing */}
                        <InputMenu href="/favorites" variant="secondary">
                            <span className="-m-1.5 flex p-1.5">
                                <Icon name="fav" color="current" />
                            </span>
                            <span className="sr-only">Favoris</span>
                        </InputMenu>
                        <span aria-hidden="true" className="h-[5px] w-px bg-red-main" />
                        <InputMenu href="/messaging" variant="secondary">
                            <span className="-m-1.5 flex p-1.5">
                                <Icon name="message" color="current" />
                            </span>
                            <span className="sr-only">Messagerie</span>
                        </InputMenu>
                    </div>
                    {/* Not in the mockup: grey-dark (variant "logout"), 38 px after the icons (gap of this nav).
                        Logged in: action={logout}, a button that runs the Server Action logout
                        (app/lib/actions.ts): it deletes the session cookies, then goes to /login.
                        Visitor (on /about): a link to the login page, same look */}
                    {loggedIn ? (
                        <InputMenu action={logout} variant="logout">Se déconnecter</InputMenu>
                    ) : (
                        <InputMenu href="/login" variant="logout">Se connecter</InputMenu>
                    )}
                </nav>
            </header>
        </>
    )
}