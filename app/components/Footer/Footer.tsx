import Image from "next/image";
import Logo_picto from "@/public/image/logo-kasa-picto.svg"
export default function Footer(){
    const currentYear : string = new Date().getFullYear().toString()
    console.log(currentYear);
    
    return(
        <footer className="flex h-[17px] items-center justify-between bg-white border-1 border-grey-light px-[8px] py-[40px]">
            <Image
                src={Logo_picto}
                alt="Logo Kasa simple"
                loading="eager"

            />
            <p>© {currentYear} Kasa. All rights reserved</p>

        </footer>
    )
}