"use client"
import { useRouter } from "next/navigation"
import Button from "@/app/components/Button/Button"

/**
 * Buttons of the 404 page (app/not-found.tsx): back to the previous page, or to the homepage.
 * "use client": router.back() needs the history of the browser.
 */
export default function NotFoundActions(){
    const router = useRouter()

    return (
        <div className="flex flex-col gap-[14px]">
            <Button onClick={() => router.push("/homepage")} className="w-[200px]">Accueil</Button>
            <Button onClick={() => router.push("/about")} className="w-[200px]">Logements</Button>
        </div>
  )
}