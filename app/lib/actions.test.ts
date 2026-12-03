import { afterEach, describe, expect, it, vi } from "vitest"
import type { AuthData } from "@/app/lib/types"

// Unit tests of the Server Actions of the login and sign-up forms (app/lib/actions.ts).
// They run without Next.js and without backend: what they call is replaced by fakes (vi.fn).

// vi.hoisted: these fakes are created BEFORE the imports (vi.mock is moved to the top of the file
// by Vitest, so it can only use what vi.hoisted created)
const { cookieStore, login, register, redirect } = vi.hoisted(() => ({
    // The cookies of the answer (next/headers): we only look at what is written in them
    cookieStore: { set: vi.fn(), delete: vi.fn() },
    // The API (api.ts): each test decides what it answers
    login: vi.fn(),
    register: vi.fn(),
    // The real redirect() stops the action by throwing an error (Next.js catches it and
    // changes the page): the fake does the same, so the code after it never runs
    redirect: vi.fn((url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`)
    }),
}))

vi.mock("next/headers", () => ({ cookies: async () => cookieStore }))
vi.mock("next/navigation", () => ({ redirect }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/app/lib/api", () => ({
    login,
    register,
    // Also imported by actions.ts, not used by these tests
    createProperty: vi.fn(),
    uploadImage: vi.fn(),
    addRating: vi.fn(),
    addFavorite: vi.fn(),
    removeFavorite: vi.fn(),
    getCurrentUser: vi.fn(),
    TOKEN_COOKIE_NAME: "token",
    USER_COOKIE_NAME: "user",
}))

// Imported after the vi.mock: actions.ts gets the fakes above
import { loginAction, registerAction } from "./actions"

/** A form as the browser sends it (name of the field → what was typed) */
function form(fields: Record<string, string>) {
    const data = new FormData()
    for (const [name, value] of Object.entries(fields)) data.append(name, value)
    return data
}

/** A JWT token with its expiry date ("exp", in seconds). The signature is not checked by the front */
function jwt(exp: number) {
    const payload = Buffer.from(JSON.stringify({ id: 14, exp })).toString("base64url")
    return `header.${payload}.signature`
}

const EXP = 1_800_000_000 // 15/01/2027
const SESSION: AuthData = {
    token: jwt(EXP),
    user: { id: 14, name: "Marie Dupont", email: "marie@kasa.fr", picture: null, role: "owner" },
}

/** Answers of the API */
const success = (data: AuthData) => ({ success: true, data })
const failure = (status: number, message: string) => ({ success: false, status, message, error: "backend error" })

afterEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
})

describe("loginAction (connexion)", () => {
    it("envoie l'email sans espaces autour, et le mot de passe tel quel", async () => {
        login.mockResolvedValue(failure(401, "Email ou mot de passe incorrect"))

        await loginAction(undefined, form({ email: "  marie@kasa.fr ", password: " secret " }))

        // A space can be part of a password: it is not removed
        expect(login).toHaveBeenCalledWith({ email: "marie@kasa.fr", password: " secret " })
    })

    it("identifiants refusés : renvoie le message de l'API et garde l'email, jamais le mot de passe", async () => {
        login.mockResolvedValue(failure(401, "Email ou mot de passe incorrect"))

        const state = await loginAction(undefined, form({ email: "marie@kasa.fr", password: "mauvais" }))

        expect(state).toEqual({
            message: "Email ou mot de passe incorrect",
            errors: [],
            values: { email: "marie@kasa.fr" },
        })
        // No session, and the user stays on the login page
        expect(cookieStore.set).not.toHaveBeenCalled()
        expect(redirect).not.toHaveBeenCalled()
    })

    it("connexion réussie : enregistre la session dans 2 cookies httpOnly, puis va sur l'accueil", async () => {
        login.mockResolvedValue(success(SESSION))

        await expect(loginAction(undefined, form({ email: "marie@kasa.fr", password: "secret" }))).rejects.toThrow(
            "NEXT_REDIRECT /homepage"
        )

        // httpOnly: the JavaScript of the page can't read them. They expire with the token
        const options = expect.objectContaining({
            httpOnly: true,
            sameSite: "lax",
            path: "/",
            expires: new Date(EXP * 1000),
        })
        expect(cookieStore.set).toHaveBeenCalledWith("token", SESSION.token, options)
        expect(cookieStore.set).toHaveBeenCalledWith("user", JSON.stringify(SESSION.user), options)
        expect(redirect).toHaveBeenCalledWith("/homepage")
    })

    it("token sans date d'expiration : la session dure 7 jours", async () => {
        // Only Date is faked: the promises keep working
        vi.useFakeTimers({ toFake: ["Date"] })
        vi.setSystemTime(new Date("2026-12-03T12:00:00Z"))
        login.mockResolvedValue(success({ ...SESSION, token: "pas-un-jwt" }))

        await expect(loginAction(undefined, form({ email: "marie@kasa.fr", password: "secret" }))).rejects.toThrow(
            "NEXT_REDIRECT"
        )

        expect(cookieStore.set).toHaveBeenCalledWith(
            "token",
            "pas-un-jwt",
            expect.objectContaining({ expires: new Date("2026-12-10T12:00:00Z") })
        )
    })
})

describe("registerAction (inscription)", () => {
    /** The fields of a sign-up form that the backend accepts... */
    const FIELDS = { lastname: "Dupont", firstname: "Marie", email: "marie@kasa.fr", password: "123456" }
    /** ...with the box of the terms of use checked (a checked box sends "on") */
    const VALID = { ...FIELDS, terms: "on" }

    it("formulaire vide : liste toutes les erreurs, sans appeler l'API", async () => {
        // The browser blocks an empty form (required), but it can be bypassed: the server checks again
        const state = await registerAction(undefined, form({}))

        expect(state?.message).toBe("Données d'inscription invalides")
        expect(state?.errors).toEqual([
            "Le nom est obligatoire",
            "Le prénom est obligatoire",
            "L'email n'est pas valide",
            "Le mot de passe doit contenir au moins 6 caractères",
            "Vous devez accepter les conditions générales d’utilisation",
        ])
        expect(register).not.toHaveBeenCalled()
    })

    it("email invalide et mot de passe trop court : les 2 erreurs, et les champs restent remplis", async () => {
        const state = await registerAction(undefined, form({ ...VALID, email: "marie@kasa", password: "12345" }))

        expect(state?.errors).toEqual([
            "L'email n'est pas valide",
            "Le mot de passe doit contenir au moins 6 caractères",
        ])
        // What was typed comes back to fill the form again. Never the password
        expect(state?.values).toEqual({ lastname: "Dupont", firstname: "Marie", email: "marie@kasa", terms: "on" })
        expect(register).not.toHaveBeenCalled()
    })

    it("conditions générales non cochées : inscription refusée", async () => {
        // An unchecked box is not in the FormData at all
        const state = await registerAction(undefined, form(FIELDS))

        expect(state?.errors).toEqual(["Vous devez accepter les conditions générales d’utilisation"])
        expect(state?.values.terms).toBe("")
        expect(register).not.toHaveBeenCalled()
    })

    it("inscription valide : crée le compte « Prénom Nom » (propriétaire), enregistre la session, va sur l'accueil", async () => {
        register.mockResolvedValue(success(SESSION))

        // Spaces around the fields are removed. 6 characters: the minimum for the password
        await expect(
            registerAction(undefined, form({ ...VALID, lastname: " Dupont ", firstname: " Marie ", email: " marie@kasa.fr " }))
        ).rejects.toThrow("NEXT_REDIRECT /homepage")

        // The backend has only one "name" field
        expect(register).toHaveBeenCalledWith({
            name: "Marie Dupont",
            email: "marie@kasa.fr",
            password: "123456",
            role: "owner",
        })
        expect(cookieStore.set).toHaveBeenCalledWith("token", SESSION.token, expect.anything())
        expect(cookieStore.set).toHaveBeenCalledWith("user", JSON.stringify(SESSION.user), expect.anything())
    })

    it("email déjà utilisé : renvoie le message de l'API et garde les champs remplis", async () => {
        register.mockResolvedValue(failure(409, "Un compte existe déjà avec cet email"))

        const state = await registerAction(undefined, form(VALID))

        expect(state).toEqual({
            message: "Un compte existe déjà avec cet email",
            errors: [],
            values: { lastname: "Dupont", firstname: "Marie", email: "marie@kasa.fr", terms: "on" },
        })
        expect(cookieStore.set).not.toHaveBeenCalled()
        expect(redirect).not.toHaveBeenCalled()
    })
})
