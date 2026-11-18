import type { Metadata } from "next"

export const metadata: Metadata = {
    title: "Detail logement"
}

type Props = {
    params: Promise<{id:string}>
}


export default async function PropertyDetailPage({params}:Props){
    const {id} = await params;
    return(
        <div>
            <h1>la page détail d&apos;un logement : {id}</h1>
        </div>
    )
}