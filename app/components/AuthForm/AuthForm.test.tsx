import { afterEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { AuthFormState } from "@/app/lib/actions"
import AuthForm from "./AuthForm"

// Unit tests of the login and sign-up form (AuthForm), without server:
// the Server Actions are replaced by fakes (vi.fn) whose answer each test chooses.
// (The actions themselves are tested in app/lib/actions.test.ts)

const { loginAction, registerAction } = vi.hoisted(() => ({
    loginAction: vi.fn(),
    registerAction: vi.fn(),
}))
vi.mock("@/app/lib/actions", () => ({ loginAction, registerAction }))

afterEach(() => {
    vi.clearAllMocks()
})

/** An error state, as the actions return it */
function errorState(message: string, values: Record<string, string>, errors: string[] = []): AuthFormState {
    return { message, errors, values }
}

/** Fills the login form and sends it */
async function logIn(user: ReturnType<typeof userEvent.setup>, password = "secret") {
    await user.type(screen.getByLabelText("Adresse email"), "marie@kasa.fr")
    await user.type(screen.getByLabelText("Mot de passe"), password)
    await user.click(screen.getByRole("button", { name: "Se connecter" }))
}

describe("AuthForm en connexion (isLogin)", () => {
    it("affiche l'email, le mot de passe et le bouton « Se connecter », sans les champs de l'inscription", () => {
        render(<AuthForm isLogin />)

        const email = screen.getByLabelText("Adresse email")
        expect(email).toHaveAttribute("type", "email")
        expect(email).toBeRequired()
        const password = screen.getByLabelText("Mot de passe")
        expect(password).toHaveAttribute("type", "password")
        // The browser (and the password managers) offer the saved password
        expect(password).toHaveAttribute("autocomplete", "current-password")
        expect(screen.getByRole("button", { name: "Se connecter" })).toBeEnabled()

        expect(screen.queryByLabelText("Nom")).not.toBeInTheDocument()
        expect(screen.queryByLabelText("Prénom")).not.toBeInTheDocument()
        expect(screen.queryByRole("checkbox")).not.toBeInTheDocument()
    })

    it("envoie ce que l'utilisateur a tapé à loginAction", async () => {
        const user = userEvent.setup()
        loginAction.mockResolvedValue(undefined)
        render(<AuthForm isLogin />)

        await logIn(user)

        expect(loginAction).toHaveBeenCalledTimes(1)
        // useActionState gives the action: (previous state, FormData of the form)
        const formData: FormData = loginAction.mock.calls[0][1]
        expect(formData.get("email")).toBe("marie@kasa.fr")
        expect(formData.get("password")).toBe("secret")
        expect(registerAction).not.toHaveBeenCalled()
    })

    it("pendant l'envoi : bouton grisé « Connexion » avec le spinner, puis il revient", async () => {
        const user = userEvent.setup()
        // The action doesn't answer until the test calls answer()
        let answer: (state: AuthFormState) => void = () => {}
        loginAction.mockReturnValue(new Promise<AuthFormState>((resolve) => (answer = resolve)))
        render(<AuthForm isLogin />)

        await logIn(user)

        // Disabled: a second click can't send the form again.
        // The Spinner is the only <svg> of the button (decorative: aria-hidden)
        const pending = await screen.findByRole("button", { name: "Connexion" })
        expect(pending).toBeDisabled()
        expect(pending.querySelector("svg")).toBeInTheDocument()

        answer(errorState("Email ou mot de passe incorrect", { email: "marie@kasa.fr" }))
        const button = await screen.findByRole("button", { name: "Se connecter" })
        expect(button).toBeEnabled()
        expect(button.querySelector("svg")).not.toBeInTheDocument()
    })

    it("identifiants refusés : affiche le message, garde l'email et vide le mot de passe", async () => {
        const user = userEvent.setup()
        loginAction.mockResolvedValue(errorState("Email ou mot de passe incorrect", { email: "marie@kasa.fr" }))
        render(<AuthForm isLogin />)

        await logIn(user, "mauvais")

        // role="alert": read at once by screen readers
        expect(await screen.findByRole("alert")).toHaveTextContent("Email ou mot de passe incorrect")
        expect(screen.getByLabelText("Adresse email")).toHaveValue("marie@kasa.fr")
        expect(screen.getByLabelText("Mot de passe")).toHaveValue("")
    })

    it("la croix ferme le message, et une nouvelle erreur le réaffiche", async () => {
        const user = userEvent.setup()
        // Each sending returns a NEW state object (like the real action)
        loginAction.mockImplementation(async () => errorState("Email ou mot de passe incorrect", { email: "marie@kasa.fr" }))
        render(<AuthForm isLogin />)

        await logIn(user)
        await user.click(await screen.findByRole("button", { name: "Fermer l'alerte" }))
        expect(screen.queryByRole("alert")).not.toBeInTheDocument()

        // The email is still there (state of the action): only the password is typed again
        await user.type(screen.getByLabelText("Mot de passe"), "encore")
        await user.click(screen.getByRole("button", { name: "Se connecter" }))
        expect(await screen.findByRole("alert")).toHaveTextContent("Email ou mot de passe incorrect")
    })
})

describe("AuthForm en inscription", () => {
    /** Fills the whole sign-up form and sends it */
    async function signUp(user: ReturnType<typeof userEvent.setup>) {
        await user.type(screen.getByLabelText("Nom"), "Dupont")
        await user.type(screen.getByLabelText("Prénom"), "Marie")
        await user.type(screen.getByLabelText("Adresse email"), "marie@kasa.fr")
        await user.type(screen.getByLabelText("Mot de passe"), "123456")
        await user.click(screen.getByRole("checkbox", { name: /conditions générales d’utilisation/ }))
        await user.click(screen.getByRole("button", { name: "S’inscrire" }))
    }

    it("affiche nom, prénom, email, mot de passe et les conditions générales, tous obligatoires", () => {
        render(<AuthForm />)

        expect(screen.getByLabelText("Nom")).toBeRequired()
        expect(screen.getByLabelText("Prénom")).toBeRequired()
        expect(screen.getByLabelText("Adresse email")).toBeRequired()
        // A new password: the browser can offer a strong one
        expect(screen.getByLabelText("Mot de passe")).toHaveAttribute("autocomplete", "new-password")
        const terms = screen.getByRole("checkbox", { name: /conditions générales d’utilisation/ })
        expect(terms).toBeRequired()
        expect(terms).not.toBeChecked()
        expect(screen.getByRole("button", { name: "S’inscrire" })).toBeInTheDocument()
    })

    it("email invalide : pas de blocage du navigateur, l'erreur de registerAction dans l'Alert", async () => {
        const user = userEvent.setup()
        registerAction.mockResolvedValue(
            errorState(
                "Données d'inscription invalides",
                { lastname: "Dupont", firstname: "Marie", email: "marie", terms: "on" },
                ["L'email n'est pas valide"]
            )
        )
        render(<AuthForm />)

        await user.type(screen.getByLabelText("Nom"), "Dupont")
        await user.type(screen.getByLabelText("Prénom"), "Marie")
        await user.type(screen.getByLabelText("Adresse email"), "marie")
        await user.type(screen.getByLabelText("Mot de passe"), "123456")
        await user.click(screen.getByRole("checkbox", { name: /conditions générales d’utilisation/ }))
        await user.click(screen.getByRole("button", { name: "S’inscrire" }))

        // noValidate: the form is sent, the server checks the email
        expect(registerAction).toHaveBeenCalledTimes(1)
        expect((registerAction.mock.calls[0][1] as FormData).get("email")).toBe("marie")
        const alert = await screen.findByRole("alert")
        expect(alert).toHaveTextContent("Données d'inscription invalides")
        expect(alert).toHaveTextContent("L'email n'est pas valide")
        expect(screen.getByLabelText("Adresse email")).toHaveValue("marie")
    })

    it("conditions non cochées : le formulaire part aussi, registerAction renvoie l'erreur", async () => {
        const user = userEvent.setup()
        registerAction.mockResolvedValue(undefined)
        render(<AuthForm />)

        // Everything is filled, except the box of the terms of use
        await user.type(screen.getByLabelText("Nom"), "Dupont")
        await user.type(screen.getByLabelText("Prénom"), "Marie")
        await user.type(screen.getByLabelText("Adresse email"), "marie@kasa.fr")
        await user.type(screen.getByLabelText("Mot de passe"), "123456")
        await user.click(screen.getByRole("button", { name: "S’inscrire" }))

        expect(registerAction).toHaveBeenCalledTimes(1)
        expect((registerAction.mock.calls[0][1] as FormData).get("terms")).toBeNull()
    })

    it("envoie les champs à registerAction (pas à loginAction)", async () => {
        const user = userEvent.setup()
        registerAction.mockResolvedValue(undefined)
        render(<AuthForm />)

        await signUp(user)

        expect(registerAction).toHaveBeenCalledTimes(1)
        const formData: FormData = registerAction.mock.calls[0][1]
        expect(Object.fromEntries(formData)).toEqual({
            lastname: "Dupont",
            firstname: "Marie",
            email: "marie@kasa.fr",
            password: "123456",
            terms: "on",
        })
        expect(loginAction).not.toHaveBeenCalled()
    })

    it("erreur : affiche le message et sa liste de détails, et remplit à nouveau les champs", async () => {
        const user = userEvent.setup()
        registerAction.mockResolvedValue(
            errorState(
                "Données d'inscription invalides",
                { lastname: "Dupont", firstname: "Marie", email: "marie@kasa.fr", terms: "on" },
                ["Le mot de passe doit contenir au moins 6 caractères"]
            )
        )
        render(<AuthForm />)

        await signUp(user)

        const alert = await screen.findByRole("alert")
        expect(alert).toHaveTextContent("Données d'inscription invalides")
        expect(alert).toHaveTextContent("Le mot de passe doit contenir au moins 6 caractères")
        expect(screen.getByLabelText("Nom")).toHaveValue("Dupont")
        expect(screen.getByLabelText("Prénom")).toHaveValue("Marie")
        expect(screen.getByLabelText("Adresse email")).toHaveValue("marie@kasa.fr")
        expect(screen.getByLabelText("Mot de passe")).toHaveValue("")
        expect(screen.getByRole("checkbox", { name: /conditions générales d’utilisation/ })).toBeChecked()
    })
})
