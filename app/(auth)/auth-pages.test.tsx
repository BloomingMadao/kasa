import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import Login from "./login/page"
import Signin from "./signin/page"

// Unit tests of the 2 pages around AuthForm: /login and /signin.
// (The form is tested in AuthForm.test.tsx, the Server Actions in app/lib/actions.test.ts)

// The form calls Server Actions: replaced by fakes, these tests don't send it
vi.mock("@/app/lib/actions", () => ({ loginAction: vi.fn(), registerAction: vi.fn() }))

/** The login page is an async Server Component: it is called like a function
 *  (with what Next.js gives it: the URL params), then what it returns is rendered */
async function renderLogin(searchParams: Record<string, string> = {}) {
    render(await Login({ params: Promise.resolve({}), searchParams: Promise.resolve(searchParams) }))
}

describe("Page de connexion (/login)", () => {
    it("affiche le titre, le formulaire de connexion et le lien vers l'inscription", async () => {
        await renderLogin()

        expect(screen.getByRole("heading", { level: 1, name: "Heureux de vous revoir" })).toBeInTheDocument()
        expect(screen.getByRole("button", { name: "Se connecter" })).toBeInTheDocument()
        expect(screen.getByRole("link", { name: /Inscrivez-vous/ })).toHaveAttribute("href", "/signin")
    })

    it("session expirée (?expired=1) : affiche « Votre session a expiré »", async () => {
        // api.ts sends here with ?expired=1 when the backend refuses the token
        await renderLogin({ expired: "1" })

        // role="status" (variant info): read by screen readers, it's not a mistake of the user
        expect(screen.getByRole("status")).toHaveTextContent("Votre session a expiré : reconnectez-vous.")
    })

    it("sans ?expired : pas de message", async () => {
        await renderLogin()

        expect(screen.queryByRole("status")).not.toBeInTheDocument()
        expect(screen.queryByText(/session a expiré/)).not.toBeInTheDocument()
    })
})

describe("Page d'inscription (/signin)", () => {
    it("affiche le titre, le formulaire d'inscription et le lien vers la connexion", () => {
        render(<Signin />)

        expect(screen.getByRole("heading", { level: 1, name: "Rejoignez la communauté Kasa" })).toBeInTheDocument()
        expect(screen.getByRole("button", { name: "S’inscrire" })).toBeInTheDocument()
        expect(screen.getByRole("link", { name: /Se connecter/ })).toHaveAttribute("href", "/login")
    })

    it("comme les maquettes d'inscription : pas de lien « Mot de passe oublié »", () => {
        render(<Signin />)

        expect(screen.queryByRole("link", { name: "Mot de passe oublié" })).not.toBeInTheDocument()
    })
})
