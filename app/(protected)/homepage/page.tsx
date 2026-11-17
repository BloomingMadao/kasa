import type { Metadata } from "next"

export const metadata: Metadata = {
    title: "Page d'accueil"
}

export default function Homepage(){
    return(
        <div>
            <h1>La page d&apos;accueil</h1>
        </div>
    )
}