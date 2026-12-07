import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import Logo from "@/public/image/logo-kasa-full.svg"
import AuthForm from "@/app/components/AuthForm/AuthForm"
import Alert from "@/app/components/Alert/Alert"

export const metadata: Metadata = {
    title: "Page de connexion"
}

/**
 * searchParams: what comes after the "?" in the URL.
 * ?expired=1: the session has expired (see request() in app/lib/api.ts and proxy.ts)
 */
export default async function Login({ searchParams }: PageProps<"/login">){
    const { expired } = await searchParams

    return(
        // w-full max-w-[742px]: 742 px wide like the mockup, but never wider than the screen
        // (a fixed w-[742px] goes past the edges of a phone screen)
        // max-lg: = mobile mockup (under 1024 px, like the Header/MobileNav switch):
        // 16 px inside on the left and right, 32 px above and below. Figma draws the 1 px
        // line inside the card, but in CSS the border takes 1 px: so 15 px / 31 px + the border
        <div className="flex w-full max-w-[742px] flex-col items-center gap-[38px] rounded-[10px] border-1 border-grey-light bg-white p-[80px] max-lg:px-[15px] max-lg:py-[31px]">
            <Image src={Logo} alt="Logo Kasa"/>
            <div className="flex flex-col items-center gap-[8px] max-w-[582px]">
                {/* Mobile: 24 px title, 34 px lines (mockup) */}
                <h1 className="text-center max-lg:text-[24px] max-lg:leading-[34px]">Heureux de vous revoir</h1>
                {/* text-center: centers the lines of the text (items-center only works on a flex container)
                    Mobile: 20 px lines, and the text wraps on its own (the <br> is only for desktop:
                    max-lg:hidden). Spaces around the <br>: without the <br>, the words stay apart */}
                <p className="text-center text-[14px] max-lg:leading-5">Connectez-vous pour retrouver vos réservations, vos <br className="max-lg:hidden"/> annonces et tout ce qui rend vos séjours uniques.</p>
            </div>
            {/* variant="info": grey, it's not a mistake of the user.
                No cross: this page is a Server Component, it can't give a function (onClose) to Alert.
                The message goes away on its own once the user is logged in */}
            {expired && (
                <Alert variant="info" message="Votre session a expiré&nbsp;: reconnectez-vous." className="max-w-[360px]" />
            )}
            <AuthForm isLogin />
            {/* Mobile mockup: 20 px between the button and the links (38 px gap of the card - 18 px) */}
            <div className="flex w-full max-w-[360px] flex-col items-center gap-[12px] max-lg:-mt-[18px]">
                <Link href={"#"}>Mot de passe oublié</Link>
                {/* &nbsp; before "?": the "?" never goes alone to the next line (narrow screens) */}
                <Link href={"/signin"}>Pas encore de compte&nbsp;? <span>Inscrivez-vous</span></Link>
            </div>
        </div>
    )
}
