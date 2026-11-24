import { ReactNode } from "react"
import Link from "next/link"
type InputProps = {
    children : ReactNode,
    href?:string
}
export default function InputMenu({
    children,
    href='#'
} :InputProps){
    return (
        <Link href={href} className="InputMenu">
            {children}
        </Link>
    )
}