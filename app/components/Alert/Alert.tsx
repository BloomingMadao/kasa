import Icon from "@/app/components/Icon/Icon"

type AlertProps = {
    /** Main message, in bold, e.g. "Email ou mot de passe incorrect" */
    message: string
    /** Optional details, as a list under the message (e.g. "Le prénom est obligatoire") */
    errors?: string[]
    /**
     * "error" (default): red-main. "info": grey-dark, for a message that is not an error
     * (e.g. "Votre session a expiré"). "success": green-main, after an action that worked
     * (e.g. "Message envoyé"; the green is not in the mockups)
     */
    variant?: "error" | "info" | "success"
    /**
     * If onClose is given, a cross is shown to close the alert.
     * The parent decides: it stops showing the Alert when onClose is called (see AuthForm)
     */
    onClose?: () => void
    /** Extra classes, e.g. a max width: className="max-w-[360px]" */
    className?: string
}

/** Full class names (not `alert-${variant}`): easier to find in globals.css */
const VARIANT_CLASSES = {
    error: "alert-error",
    info: "alert-info",
    success: "alert-success",
}

/**
 * Message of a form or a page (inspired by the Alert of Abricot).
 * role="alert" (error): screen readers read it at once, wherever the focus is.
 * role="status" (info, success): read too, but without cutting off what is being read.
 * No "use client": it works in Server and Client Components.
 * (onClose is a function: only a Client Component can give it, e.g. AuthForm)
 */
export default function Alert({
    message,
    errors = [],
    variant = "error",
    onClose,
    className = "",
}: AlertProps) {
    return (
        <div
            role={variant === "error" ? "alert" : "status"}
            className={`alert ${VARIANT_CLASSES[variant]} ${className}`}
        >
            {/* flex-1: the text takes all the width, the cross stays on the right.
                min-w-0: a very long word goes to the next line instead of pushing the cross out */}
            <div className="min-w-0 flex-1">
                <p className="alert-message">{message}</p>
                {errors.length > 0 && (
                    <ul className="alert-errors">
                        {errors.map((error) => <li key={error}>{error}</li>)}
                    </ul>
                )}
            </div>

            {onClose && (
                // type="button" is REQUIRED: inside a form, a button without a type is a "submit"
                // button, and a click on the cross would send the form again.
                // aria-label: the cross is an icon, screen readers need a text to read
                <button type="button" onClick={onClose} aria-label="Fermer l'alerte" className="alert-close">
                    <Icon name="close" color="current" />
                </button>
            )}
        </div>
    )
}
