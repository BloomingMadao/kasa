import { afterEach, describe, expect, it, vi } from "vitest"
import robots from "./robots"
import sitemap from "./sitemap"
import { SITE_URL } from "./lib/site"

// Unit tests of the files for search engines (step 7): app/sitemap.ts, app/robots.ts,
// and of the address of the site they use (app/lib/site.ts)

/** The pages that need an account (proxy.ts sends a visitor to /login) */
const PRIVATE_PAGES = ["/homepage", "/property/appartement-cosy", "/favorites", "/messaging"]

describe("sitemap.xml", () => {
    it("liste seulement les pages sans compte : À propos, connexion, inscription", () => {
        expect(sitemap().map((page) => page.url)).toEqual([
            `${SITE_URL}/about`,
            `${SITE_URL}/login`,
            `${SITE_URL}/signin`,
        ])
    })

    it("aucune page privée (un moteur de recherche serait renvoyé vers /login)", () => {
        const urls = sitemap().map((page) => page.url)

        for (const path of PRIVATE_PAGES) expect(urls).not.toContain(`${SITE_URL}${path}`)
    })
})

describe("robots.txt", () => {
    it("autorise tout le site sauf /debug, et donne l'adresse du sitemap", () => {
        expect(robots()).toEqual({
            rules: { userAgent: "*", allow: "/", disallow: "/debug" },
            sitemap: `${SITE_URL}/sitemap.xml`,
        })
    })

    it("n'interdit aucune page privée : Lighthouse compterait une erreur SEO", () => {
        // rules and disallow can be a value or a list: everything is put in one list
        const disallowed = [robots().rules].flat().flatMap((rule) => [rule.disallow ?? []].flat())

        for (const path of PRIVATE_PAGES) {
            expect(disallowed.some((rule) => path.startsWith(rule))).toBe(false)
        }
    })
})

describe("SITE_URL (adresse du site, app/lib/site.ts)", () => {
    // site.ts reads the variables when it is loaded: it is loaded again for each test
    async function siteUrl() {
        vi.resetModules()
        return (await import("./lib/site")).SITE_URL
    }

    afterEach(() => {
        vi.unstubAllEnvs()
    })

    it("SITE_URL (de .env.local) en premier, sans le « / » final", async () => {
        vi.stubEnv("SITE_URL", "https://kasa.example.com/")
        vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "kasa.vercel.app")

        expect(await siteUrl()).toBe("https://kasa.example.com")
    })

    it("sinon, sur Vercel : son adresse de production, en https", async () => {
        vi.stubEnv("SITE_URL", "")
        vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "kasa.vercel.app")

        expect(await siteUrl()).toBe("https://kasa.vercel.app")
    })

    it("sinon : l'adresse locale", async () => {
        vi.stubEnv("SITE_URL", "")
        vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "")

        expect(await siteUrl()).toBe("http://localhost:3000")
    })
})
