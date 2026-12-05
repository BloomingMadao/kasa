// @vitest-environment node
// (node: the real File / Response of Node.js, as on the server)
import { describe, expect, it, vi } from "vitest"

// Unit tests of the images "uploaded" in mock mode: uploadImage (mock-api.ts) keeps them
// in memory, GET /api/mock-uploads/<file name> shows them, deleteImages forgets them.

// No mock delay; connection() (Next.js) only works during a real request: replaced
vi.hoisted(() => {
    process.env.MOCK_DELAY_MS = "0"
})
vi.mock("next/server", async (importOriginal) => ({
    ...(await importOriginal<typeof import("next/server")>()),
    connection: async () => {},
}))

import { deleteImages, login, uploadImage } from "@/app/lib/mock-api"
import { MOCK_PASSWORD } from "@/app/lib/mock-data"
import { GET } from "./route"

/** Token of the demo owner account (role "owner": can upload images) */
async function ownerToken() {
    const response = await login({ email: "owner@kasa.fr", password: MOCK_PASSWORD })
    if (!response.success) throw new Error("login refused")
    return response.data.token
}

/** An image file of `size` bytes, each byte = `fill` */
function image(name: string, type: string, size = 100, fill = 7) {
    return new File([new Uint8Array(size).fill(fill)], name, { type })
}

/** Uploads an image in mock mode, answers its URL and its file name */
async function upload(file: File) {
    const response = await uploadImage(await ownerToken(), file, "property-picture")
    if (!response.success) throw new Error(response.message)
    return { url: response.data.url, name: response.data.url.split("/").pop()! }
}

/** Calls GET /api/mock-uploads/<name> */
function show(name: string) {
    return GET(new Request(`http://localhost/api/mock-uploads/${name}`), { params: Promise.resolve({ name }) })
}

describe("images en mode mock", () => {
    it("l'image envoyée est gardée et affichée telle quelle, avec son format", async () => {
        const { url, name } = await upload(image("Salon.PNG", "image/png", 100, 42))

        // Same kind of file name as the backend (date-random.extension), extension in lower case
        expect(url).toMatch(/^\/api\/mock-uploads\/\d+-[0-9a-f]{8}\.png$/)
        const response = await show(name)
        expect(response.status).toBe(200)
        expect(response.headers.get("Content-Type")).toBe("image/png")
        expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff")
        expect(response.headers.get("Cache-Control")).toBe("public, max-age=31536000, immutable")
        expect(new Uint8Array(await response.arrayBuffer())).toEqual(new Uint8Array(100).fill(42))
    })

    it("nom inconnu : 404", async () => {
        const response = await show("1700000000000-inconnu.jpg")
        expect(response.status).toBe(404)
    })

    it("deleteImages l'oublie : 404 ensuite", async () => {
        const { url, name } = await upload(image("chambre.jpg", "image/jpeg"))

        const response = await deleteImages(await ownerToken(), { url })

        expect(response.success && response.data.deleted).toEqual([name])
        expect((await show(name)).status).toBe(404)
    })

    it("au-delà de 50 Mo gardés, les images les plus anciennes sont oubliées", async () => {
        const names: string[] = []
        // 13 images of 4 MB = 52 MB
        for (let index = 0; index < 13; index++) {
            names.push((await upload(image(`photo-${index}.jpg`, "image/jpeg", 4 * 1024 * 1024))).name)
        }

        expect((await show(names[0])).status).toBe(404)
        expect((await show(names[12])).status).toBe(200)
    })
})
