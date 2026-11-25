import Image from "next/image"
import InputMenu from "@/app/components/InputMenu/InputMenu"
import Icon from "@/app/components/Icon/Icon"
import MobileNav from "@/app/components/MobileNav/MobileNav"
import Logo from "@/public/image/logo-kasa-full.svg"

export default function Header(){
    return(
        <>
            {/* Phones and tablets: MobileNav. From lg (1024 px): the desktop header below */}
            <MobileNav />

            {/* Mockup (1440 px page): a 782 px wide card, centered, 40 px from the top.
                Content starts 100 px from the left edge (px-[100px]), like in Figma. */}
            <header className="mx-auto mt-10 hidden w-full max-w-[782px] items-center gap-[50px] rounded-[10px] bg-white px-[100px] py-2 shadow-[0_4px_4px_rgba(0,0,0,0.05)] lg:flex">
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
                </nav>
            </header>
        </>
    )
}