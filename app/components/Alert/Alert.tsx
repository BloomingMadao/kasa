import type { ReactNode } from "react"

type AlertProps = {
    // The message, e.g. "Adresse email ou mot de passe incorrect."
    children: ReactNode
    // Optional bold first line, e.g. "Connexion impossible"
    title?: string
    className?: string
}

// Error message of a form or a page.
// role="alert": when the Alert appears, screen readers read it at once, wherever the focus is
// (the user doesn't have to look for it). Show it only when there is an error:
// {state.error && <Alert>{state.error}</Alert>}
// No "use client": it works in Server and Client Components.
export default function Alert({ children, title, className = "" }: AlertProps) {
    return (
        <div role="alert" className={`alert ${className}`}>
            {title && <p className="alert-title">{title}</p>}
            {children}
        </div>
    )
}