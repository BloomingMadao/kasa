import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import { NETWORK_ERROR_MESSAGE } from "./utils"

// Unit tests of app/lib/api.ts with the REAL backend mode (USE_MOCK=false),
// but without backend: fetch is replaced by a fake that answers like the backend would.

const { cookieStore, redirect } = vi.hoisted(() => ({
    // The cookies of the visitor (next/headers): each test chooses if a token is there
    cookieStore: { token: undefined as string | undefined },
    // The real redirect() stops the code by throwing an error: the fake does the same
    redirect: vi.fn((url: string) => {
        throw new Error(`NEXT_REDIRECT ${url}`)
    }),
}))

vi.mock("next/headers", () => ({
    cookies: async () => ({
        get: (name: string) => (name === "token" && cookieStore.token ? { value: cookieStore.token } : undefined),
        has: (name: string) => name === "token" && cookieStore.token !== undefined,
    }),
}))
vi.mock("next/navigation", () => ({ redirect }))

const API = "http://backend.test"

// api.ts reads USE_MOCK and URL_API when it is loaded: they are set first, then it is imported
let api: typeof import("./api")
beforeAll(async () => {
    vi.stubEnv("USE_MOCK", "false")
    vi.stubEnv("URL_API", `${API}/`) // the final "/" is removed by api.ts
    api = await import("./api")
})

/** The fake backend: path → [HTTP code, JSON body]. An unknown path: 404 */
function backend(routes: Record<string, [number, unknown]>) {
    // Same parameters as the real fetch: the tests read the 2nd one (headers sent)
    const fetch = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async (url) => {
        const [status, body] = routes[url.replace(API, "")] ?? [404, { error: "Not found" }]
        return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })
    })
    vi.stubGlobal("fetch", fetch)
    return fetch
}

/** Paths asked to the backend, in order */
const askedPaths = (fetch: ReturnType<typeof backend>) => fetch.mock.calls.map(([url]) => url.replace(API, ""))

const LIST = [
    { id: "c67ab8a7", slug: "appartement-cosy", title: "Appartement cosy", cover: "/uploads/cosy.jpg", price_per_night: 100 },
    { id: "b9123946", slug: "studio-lumineux", title: "Studio lumineux", cover: null, price_per_night: 80 },
]

afterEach(() => {
    cookieStore.token = undefined
    vi.unstubAllGlobals()
    vi.clearAllMocks()
})

describe("getPropertyBySlug (URL /property/<slug>)", () => {
    it("trouve l'id du slug dans la liste, puis demande le détail de CE logement", async () => {
        const fetch = backend({
            "/api/properties": [200, LIST],
            "/api/properties/b9123946": [200, { ...LIST[1], pictures: ["/uploads/1.jpg"] }],
        })

        const response = await api.getPropertyBySlug("studio-lumineux")

        expect(askedPaths(fetch)).toEqual(["/api/properties", "/api/properties/b9123946"])
        expect(response).toMatchObject({ success: true, data: { id: "b9123946", title: "Studio lumineux" } })
        // The paths of the images become full URLs of the backend
        if (response.success) expect(response.data.pictures).toEqual([`${API}/uploads/1.jpg`])
    })

    it("slug inconnu : 404 « Ce logement n'existe pas ou plus », sans 2e requête", async () => {
        const fetch = backend({ "/api/properties": [200, LIST] })

        const response = await api.getPropertyBySlug("nimporte-quoi")

        expect(response).toMatchObject({ success: false, status: 404, message: "Ce logement n'existe pas ou plus" })
        expect(askedPaths(fetch)).toEqual(["/api/properties"])
    })

    it("une ancienne URL avec l'id ne marche plus : l'id n'est pas un slug", async () => {
        backend({ "/api/properties": [200, LIST] })

        const response = await api.getPropertyBySlug("c67ab8a7")

        expect(response).toMatchObject({ success: false, status: 404 })
    })

    it("backend arrêté : renvoie le message général, sans 2e requête", async () => {
        const fetch = vi.fn(async () => {
            throw new TypeError("fetch failed")
        })
        vi.stubGlobal("fetch", fetch)

        const response = await api.getPropertyBySlug("appartement-cosy")

        expect(response).toEqual({ success: false, status: 0, message: NETWORK_ERROR_MESSAGE, error: "NETWORK_ERROR" })
        expect(fetch).toHaveBeenCalledTimes(1)
    })
})

describe("request (appels au backend)", () => {
    it("connecté : envoie le token dans l'en-tête Authorization", async () => {
        cookieStore.token = "abc"
        const fetch = backend({ "/api/properties": [200, LIST] })

        await api.getProperties()

        const init = fetch.mock.calls[0][1]
        expect(init?.headers).toMatchObject({ Authorization: "Bearer abc" })
    })

    it("visiteur : pas d'en-tête Authorization", async () => {
        const fetch = backend({ "/api/properties": [200, LIST] })

        await api.getProperties()

        const init = fetch.mock.calls[0][1]
        expect(init?.headers).not.toHaveProperty("Authorization")
    })

    it("token refusé par le backend (401) : renvoie vers /login?expired=1", async () => {
        cookieStore.token = "token-expire"
        backend({ "/api/properties": [401, { error: "authentication required" }] })

        await expect(api.getProperties()).rejects.toThrow("NEXT_REDIRECT /login?expired=1")
    })

    it("mauvais mot de passe (401 sans token) : pas de redirection, le message du formulaire", async () => {
        backend({ "/auth/login": [401, { error: "invalid credentials" }] })

        const response = await api.login({ email: "marie@kasa.fr", password: "mauvais" })

        expect(response).toMatchObject({ success: false, status: 401, message: "Email ou mot de passe incorrect" })
        expect(redirect).not.toHaveBeenCalled()
    })
})

describe("updateUser (photo du compte, PATCH /api/users/:id)", () => {
    it("envoie la nouvelle photo avec le token, et renvoie l'adresse complète de l'image", async () => {
        cookieStore.token = "abc"
        const fetch = backend({
            "/api/users/13": [200, { id: 13, name: "Léa", picture: "/uploads/lea.png", role: "owner" }],
        })

        const response = await api.updateUser(13, { picture: "/uploads/lea.png" })

        const [, init] = fetch.mock.calls[0]
        expect(init?.method).toBe("PATCH")
        expect(init?.headers).toMatchObject({ Authorization: "Bearer abc", "Content-Type": "application/json" })
        expect(JSON.parse(String(init?.body))).toEqual({ picture: "/uploads/lea.png" })
        expect(response).toEqual({
            success: true,
            data: { id: 13, name: "Léa", picture: `${API}/uploads/lea.png`, role: "owner" },
        })
    })

    it("compte disparu (base du backend remise à zéro) : message en français", async () => {
        cookieStore.token = "abc"
        backend({ "/api/users/13": [404, { error: "User not found" }] })

        const response = await api.updateUser(13, { picture: null })

        expect(response).toMatchObject({ success: false, status: 404, message: "Votre compte n'existe plus : reconnectez-vous" })
    })
})

describe("accountStorageId (clé des favoris et des messages dans localStorage)", () => {
    it("dépend de l'email, pas de l'id : un nouveau compte qui reçoit le même id n'a pas la même clé", () => {
        const ancien = api.accountStorageId({ id: 13, email: "alice@kasa.fr" })
        const nouveau = api.accountStorageId({ id: 13, email: "bruno@kasa.fr" })

        expect(ancien).toMatch(/^[0-9a-f]{16}$/)
        expect(nouveau).not.toBe(ancien)
    })

    it("même email (majuscules ou espaces compris) : même clé, même après une remise à zéro des ids", () => {
        expect(api.accountStorageId({ id: 13, email: "alice@kasa.fr" })).toBe(
            api.accountStorageId({ id: 27, email: " Alice@Kasa.fr " })
        )
    })

    it("n'écrit pas l'email en clair dans la clé", () => {
        expect(api.accountStorageId({ id: 13, email: "alice@kasa.fr" })).not.toContain("alice")
    })

    it("sans email : l'id, comme avant", () => {
        expect(api.accountStorageId({ id: 13, email: null })).toBe("13")
    })
})

describe("ensureSessionAccount (le compte de la session existe encore dans le backend)", () => {
    const LEA = { id: 13, name: "Léa", email: "lea@kasa.fr", picture: null, role: "owner" as const }

    it("compte présent, même nom : rien à faire", async () => {
        cookieStore.token = "abc"
        backend({ "/api/users/13": [200, { id: 13, name: "Léa", picture: null, role: "owner" }] })

        await expect(api.ensureSessionAccount(LEA)).resolves.toBeNull()
        expect(redirect).not.toHaveBeenCalled()
    })

    it("compte effacé (base remise à zéro, token encore valide) : page de connexion ?expired=1", async () => {
        cookieStore.token = "abc"
        backend({ "/api/users/13": [404, { error: "User not found" }] })

        await expect(api.ensureSessionAccount(LEA)).rejects.toThrow("NEXT_REDIRECT /login?expired=1")
    })

    it("l'id appartient maintenant à un autre compte : page de connexion ?expired=1", async () => {
        cookieStore.token = "abc"
        backend({ "/api/users/13": [200, { id: 13, name: "Bruno", picture: null, role: "owner" }] })

        await expect(api.ensureSessionAccount(LEA)).rejects.toThrow("NEXT_REDIRECT /login?expired=1")
    })

    it("backend arrêté : renvoie l'erreur à afficher, sans déconnecter", async () => {
        cookieStore.token = "abc"
        vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")))

        await expect(api.ensureSessionAccount(LEA)).resolves.toMatchObject({ success: false, status: 0, message: NETWORK_ERROR_MESSAGE })
        expect(redirect).not.toHaveBeenCalled()
    })
})
