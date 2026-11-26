import type { Metadata } from "next"
import Link from "next/link"
import Image from "next/image"
import Logo from "@/public/image/logo-kasa-full.svg"

export const metadata: Metadata = {
    title: "Page de connexion"
}

export default function Login(){
    return(
        // w-full max-w-[742px]: 742 px wide like the mockup, but never wider than the screen
        // (a fixed w-[742px] goes past the edges of a phone screen)
        <div className="flex w-full max-w-[742px] flex-col items-center gap-[38px] rounded-[10px] border-1 border-grey-light bg-white p-[80px]">
            <Image src={Logo} alt="Logo Kasa"/>
            <div className="flex flex-col items-center gap-[8px] max-w-[582px]">
                <h1>Heureux de vous revoir</h1>
                {/* text-center: centers the lines of the text (items-center only works on a flex container) */}
                <p className="text-center text-[14px]">Connectez-vous pour retrouver vos réservations, vos <br/> annonces et tout ce qui rend vos séjours uniques.</p>
            </div>
            <p>ICI LE FORMULAIRE DE CONNEXION</p>
            <div className="flex w-full max-w-[360px] flex-col items-center gap-[12px]">
                <Link href={"#"}>Mot de passe oublié</Link>
                <Link href={"/signin"}>Pas encore de compte ? <span className="font-medium">Inscrivez-vous</span></Link>
            </div>
        </div>
    )
}