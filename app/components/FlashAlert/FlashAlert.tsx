"use client"
import { useEffect, useState } from "react"
import Alert from "@/app/components/Alert/Alert"

type FlashAlertProps = {
    /** The message, e.g. "Votre logement a bien été ajouté" */
    message: string
    /** The parameter of the address that asked for it (e.g. "added" for ?added=1) */
    param: string
    /** Extra classes (margins), given to the Alert */
    className?: string
}

/**
 * Green message shown once, after an action that changed page (e.g. ?added=1 after adding
 * a property, see createPropertyAction). The cross closes it.
 * When it shows up, the parameter is removed from the address (history.replaceState: no new
 * request, Next.js keeps the page): reloading the page doesn't show the message again.
 * "use client": the cross (state) and the address (window) are in the browser.
 */
export default function FlashAlert({ message, param, className }: FlashAlertProps) {
    const [open, setOpen] = useState(true)

    useEffect(() => {
        const url = new URL(window.location.href)
        if (!url.searchParams.has(param)) return
        url.searchParams.delete(param)
        window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`)
    }, [param])

    if (!open) return null
    return <Alert variant="success" message={message} onClose={() => setOpen(false)} className={className} />
}
