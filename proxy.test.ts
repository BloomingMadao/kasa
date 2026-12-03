import { describe, expect, it } from "vitest"
import { NextRequest, type NextResponse } from "next/server"
import { config, proxy } from "./proxy"

// Unit tests of proxy.ts: who can open which page.
// proxy() is called with a request as Next.js would build it (URL + cookies),
// then we look at its answer: a redirection (307 + "location") or "go on" (x-middleware-next).

/** A visit of the page `path`, logged in if a token is given (session cookie) */
function visit(path: string, token?: string): NextResponse {
    const headers = token ? { cookie: `token=${token}; user={}` } : undefined
    return proxy(new NextRequest(`http://localhost:3000${path}`, { headers }))
}

/** Where the answer sends the user, or null if the page opens */
function redirectedTo(response: NextResponse) {
    const location = response.headers.get("location")
    return location ? new URL(location).pathname : null
}

/** The pages that need an account */
const PRIVATE_PAGES = [
    "/",
    "/homepage",
    "/property/appartement-cosy",
    "/property/add",
    "/favorites",
    "/messaging",
    "/debug",
]

describe("proxy.ts : visiteur sans compte", () => {
    it.each(PRIVATE_PAGES)("%s → renvoyé vers /login", (path) => {
        const response = visit(path)

        expect(response.status).toBe(307)
        expect(redirectedTo(response)).toBe("/login")
    })

    it.each(["/about", "/login", "/signin"])("%s → la page s'ouvre", (path) => {
        const response = visit(path)

        expect(redirectedTo(response)).toBeNull()
        // NextResponse.next(): Next.js shows the page
        expect(response.headers.get("x-middleware-next")).toBe("1")
    })
})

describe("proxy.ts : utilisateur connecté", () => {
    it.each(["/login", "/signin"])("%s → renvoyé vers l'accueil (déjà connecté)", (path) => {
        expect(redirectedTo(visit(path, "abc"))).toBe("/homepage")
    })

    it.each(["/about", ...PRIVATE_PAGES])("%s → la page s'ouvre", (path) => {
        expect(redirectedTo(visit(path, "abc"))).toBeNull()
    })
})

describe("proxy.ts : session expirée (/login?expired=1)", () => {
    it("reste sur la page de connexion et supprime les 2 cookies de session, même avec un token", () => {
        // api.ts sends here when the backend refuses the token: the cookie is still there
        const response = visit("/login?expired=1", "token-refuse")

        // Not sent back to /homepage (it would fail again with this dead token)
        expect(redirectedTo(response)).toBeNull()
        // Deleted: an empty value that expired in 1970
        const setCookie = response.headers.get("set-cookie") ?? ""
        expect(setCookie).toMatch(/token=;.*Expires=Thu, 01 Jan 1970/)
        expect(setCookie).toMatch(/user=;.*Expires=Thu, 01 Jan 1970/)
    })
})

describe("proxy.ts : fichiers qui ne passent pas par le proxy (config.matcher)", () => {
    // Next.js reads the matcher as a regular expression on the path of the URL
    const matcher = new RegExp(`^${config.matcher[0]}$`)

    it.each(["/sitemap.xml", "/robots.txt", "/favicon.ico", "/_next/static/chunks/app.js", "/api/properties"])(
        "%s : jamais bloqué, même sans compte",
        (path) => {
            // sitemap.xml and robots.txt must stay readable by search engines
            expect(matcher.test(path)).toBe(false)
        }
    )

    it.each(["/", "/about", "/homepage", "/property/appartement-cosy"])("%s : vérifié par le proxy", (path) => {
        expect(matcher.test(path)).toBe(true)
    })
})
