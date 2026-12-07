import preview from "@/.storybook/preview"
import { loginAction, registerAction } from "@/app/lib/actions"
import { expect, mocked, userEvent, within } from "storybook/test"
import AuthForm from "./AuthForm"

// Log in / sign up form. In Storybook, the Server Actions are fake functions
// (sb.mock in .storybook/preview.tsx): each story chooses what they answer.
const meta = preview.meta({
    title: "Formulaires/AuthForm",
    component: AuthForm,
    decorators: [
        (Story) => (
            <div className="flex w-[360px] justify-center">
                <Story />
            </div>
        ),
    ],
})

/** Log in (page /login) */
export const Login = meta.story({
    name: "Connexion",
    args: { isLogin: true },
})

/** Sign up (page /signin): last name, first name, terms of use */
export const SignUp = meta.story({
    name: "Inscription",
    args: { isLogin: false },
})

/**
 * Sign up with an invalid email: the browser doesn't block the form (noValidate),
 * the error of registerAction is in the Alert
 */
export const SignUpInvalidEmail = meta.story({
    name: "Inscription : email invalide",
    args: { isLogin: false },
    beforeEach: () => {
        mocked(registerAction).mockResolvedValue({
            message: "Données d'inscription invalides",
            errors: ["L'email n'est pas valide"],
            values: { lastname: "Dupont", firstname: "Léa", email: "lea", terms: "on" },
        })
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.type(canvas.getByLabelText("Nom"), "Dupont")
        await userEvent.type(canvas.getByLabelText("Prénom"), "Léa")
        await userEvent.type(canvas.getByLabelText("Adresse email"), "lea")
        await userEvent.type(canvas.getByLabelText("Mot de passe"), "123456")
        await userEvent.click(canvas.getByRole("checkbox", { name: /conditions générales d’utilisation/ }))
        await userEvent.click(canvas.getByRole("button", { name: "S’inscrire" }))
        const alert = await canvas.findByRole("alert")
        await expect(alert).toHaveTextContent("L'email n'est pas valide")
    },
})

/** Wrong password: the message of the API in an Alert, the email kept */
export const LoginError = meta.story({
    name: "Connexion refusée",
    args: { isLogin: true },
    beforeEach: () => {
        mocked(loginAction).mockResolvedValue({
            message: "Email ou mot de passe incorrect",
            errors: [],
            values: { email: "lea@kasa.fr" },
        })
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.type(canvas.getByLabelText("Adresse email"), "lea@kasa.fr")
        await userEvent.type(canvas.getByLabelText("Mot de passe"), "mauvais")
        await userEvent.click(canvas.getByRole("button", { name: "Se connecter" }))
        await expect(await canvas.findByRole("alert")).toHaveTextContent("Email ou mot de passe incorrect")
    },
})
