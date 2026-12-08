import preview from "@/.storybook/preview"
import { fn } from "storybook/test"
import Alert from "./Alert"

// Message of a form or a page (errors of the API, validation…).
const meta = preview.meta({
    title: "Design system/Alert",
    component: Alert,
    decorators: [
        (Story) => (
            <div className="w-[360px]">
                <Story />
            </div>
        ),
    ],
})

/** Error with the details (validation of the sign-up form) */
export const Error = meta.story({
    name: "Erreur",
    args: {
        message: "Données d'inscription invalides",
        errors: ["L'email n'est pas valide", "Le mot de passe doit contenir au moins 6 caractères"],
        variant: "info",
        className: "test",
    },
})

/** Error that the user can close with the cross */
export const Closable = meta.story({
    name: "Erreur (fermable)",
    args: { message: "Email ou mot de passe incorrect", onClose: fn() },
})

/** Information, not an error (role="status") */
export const Info = meta.story({
    args: { message: "Votre session a expiré, reconnectez-vous", variant: "info" },
})

/** Success, after an action that worked (role="status"), with the cross */
export const Success = meta.story({
    name: "Succès",
    args: { message: "Message envoyé", variant: "success", onClose: fn() },
})
