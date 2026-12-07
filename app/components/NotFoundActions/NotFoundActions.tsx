import Button from "@/app/components/Button/Button"

/**
 * Buttons of the 404 page (app/not-found.tsx): "Accueil" (/homepage) and "Logements" (/about).
 * They change the page, so they are links (Button with href → `<Link>`), with the look of the
 * buttons of the mockup: they can be opened in a new tab, and screen readers announce "lien".
 * No "use client": a link needs no JavaScript of its own.
 */
export default function NotFoundActions(){
    return (
        <div className="flex flex-col gap-[14px]">
            <Button href="/homepage" className="w-[200px]">Accueil</Button>
            <Button href="/about" className="w-[200px]">Logements</Button>
        </div>
    )
}
