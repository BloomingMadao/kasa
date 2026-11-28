"use client"
import { useRouter } from "next/navigation"
import Button from "@/app/components/Button/Button"

export default function NotFoundActions(){
    const router = useRouter()

    return (
        <div className="flex flex-col gap-[14px]">
            <Button onClick={() => router.push("/homepage")} className="w-[200px]">Accueil</Button>
            <Button onClick={() => router.push("/homepage")} className="w-[200px]">Logements</Button>
        </div>
  )
}