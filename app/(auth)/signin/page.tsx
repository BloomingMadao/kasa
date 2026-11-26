import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import Logo from "@/public/image/logo-kasa-full.svg"
import AuthForm from "@/app/components/AuthForm/AuthForm"

export const metadata: Metadata = {
    title: "Page d'inscription"
}

export default function Signin(){
    return(
        // w-full max-w-[742px]: 742 px wide like the mockup, but never wider than the screen
        // (a fixed w-[742px] goes past the edges of a phone screen)
        // max-lg: = mobile mockup (under 1024 px, like the Header/MobileNav switch):
        // 16 px inside on the left and right, 32 px above and below. Figma draws the 1 px
        // line inside the card, but in CSS the border takes 1 px: so 15 px / 31 px + the border
        <div className="flex w-full max-w-[742px] flex-col items-center gap-[38px] rounded-[10px] border-1 border-grey-light bg-white p-[80px] max-lg:px-[15px] max-lg:py-[31px]">
            {/* No logo in the card on mobile (mockup) */}
            <Image src={Logo} alt="Logo Kasa" className="max-lg:hidden"/>
            <div className="flex flex-col items-center gap-[8px] max-w-[582px]">
                {/* Mobile: 24 px title, 34 px lines (mockup).
                    text-balance: when the title takes 2 lines, the browser makes them about the same
                    width: "Rejoignez la / communauté Kasa" like the mockup
                    (instead of "Rejoignez la communauté / Kasa") */}
                <h1 className="text-center text-balance max-lg:text-[24px] max-lg:leading-[34px]">Rejoignez la communaut&eacute; Kasa</h1>
                {/* text-center: centers the lines of the text (items-center only works on a flex container)
                    Mobile: 20 px lines, and the text wraps on its own (the <br> are only for desktop:
                    max-lg:hidden). Spaces around the <br>: without the <br>, the words stay apart.
                    &nbsp; before ":": the ":" never goes alone to the next line */}
                <p className="text-center text-[14px] max-lg:leading-5">Cr&eacute;ez votre compte et commencez à voyager autrement&nbsp;: r&eacute;servez des <br className="max-lg:hidden"/>logements uniques, d&eacute;couvrez de nouvelles destinations et partagez vos <br className="max-lg:hidden"/>propres lieux avec d’autres voyageurs.</p>
            </div>
            <AuthForm />
            {/* Mobile mockup: 20 px between the button and the link (38 px gap of the card - 18 px) */}
            <div className="flex w-full max-w-[360px] flex-col items-center gap-[12px] max-lg:-mt-[18px]">
                {/* Not in the mobile mockup of the sign-up page: desktop only */}
                <Link href={"#"} className="max-lg:hidden">Mot de passe oublié</Link>
                {/* &nbsp; before "?": the "?" never goes alone to the next line (narrow screens) */}
                <Link href={"/login"}>D&eacute;j&agrave; membre&nbsp;? <span>Se connecter</span></Link>
            </div>
        </div>
    )
}
