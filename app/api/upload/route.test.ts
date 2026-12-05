// @vitest-environment node
// (node: the real Request / FormData / File of Node.js, as on the server)
import { afterEach, describe, expect, it, vi } from "vitest"

// Unit tests of POST /api/upload (app/api/upload/route.ts), without backend:
// uploadImage (api.ts) is replaced by a fake whose answer each test chooses

const { uploadImage } = vi.hoisted(() => ({ uploadImage: vi.fn() }))
vi.mock("@/app/lib/api", () => ({ uploadImage }))

import { POST } from "./route"

afterEach(() => {
    vi.clearAllMocks()
})

/** The request the page sends: the file and what it is for */
function request(file?: File, purpose = "property-cover") {
    const body = new FormData()
    if (file) body.append("file", file)
    body.append("purpose", purpose)
    return new Request("http://localhost/api/upload", { method: "POST", body })
}

/** An image file of `size` bytes */
function image(size = 1000, type = "image/jpeg", name = "photo.jpg") {
    return new File([new Uint8Array(size)], name, { type })
}

describe("POST /api/upload", () => {
    it("envoie l'image au backend et renvoie son URL (201)", async () => {
        uploadImage.mockResolvedValue({ success: true, data: { url: "/uploads/123-abc.jpg" } })

        const response = await POST(request(image(), "property-picture"))

        expect(response.status).toBe(201)
        expect(await response.json()).toEqual({ url: "/uploads/123-abc.jpg" })
        const [sent, purpose] = uploadImage.mock.calls[0]
        expect(sent).toBeInstanceOf(File)
        expect(sent.name).toBe("photo.jpg")
        expect(purpose).toBe("property-picture")
    })

    it("un usage inconnu n'est pas transmis au backend", async () => {
        uploadImage.mockResolvedValue({ success: true, data: { url: "/uploads/1.jpg" } })

        await POST(request(image(), "n'importe quoi"))

        expect(uploadImage.mock.calls[0][1]).toBeUndefined()
    })

    it("sans fichier : 400, le backend n'est pas appelé", async () => {
        const response = await POST(request())

        expect(response.status).toBe(400)
        expect(await response.json()).toEqual({ error: "Aucune image reçue" })
        expect(uploadImage).not.toHaveBeenCalled()
    })

    it("vérifie de nouveau le format et la taille (la page peut être contournée)", async () => {
        const notImage = await POST(request(image(1000, "text/plain", "notes.txt")))
        expect(notImage.status).toBe(400)
        expect((await notImage.json()).error).toMatch(/n’est pas une image acceptée/)

        const tooBig = await POST(request(image(4 * 1024 * 1024 + 1)))
        expect(tooBig.status).toBe(400)
        expect((await tooBig.json()).error).toMatch(/dépasse 4\u00a0Mo/)

        expect(uploadImage).not.toHaveBeenCalled()
    })

    it("erreur du backend : son code et le message en français", async () => {
        uploadImage.mockResolvedValue({ success: false, status: 403, message: "Seuls les propriétaires peuvent envoyer des images" })

        const response = await POST(request(image()))

        expect(response.status).toBe(403)
        expect(await response.json()).toEqual({ error: "Seuls les propriétaires peuvent envoyer des images" })
    })

    it("backend injoignable (status 0) : 502", async () => {
        uploadImage.mockResolvedValue({ success: false, status: 0, message: "Une erreur est survenue" })

        const response = await POST(request(image()))

        expect(response.status).toBe(502)
    })
})
