import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import ImageField from "./ImageField"

// Unit tests of the image fields of the "Ajouter une propriété" form.
// No server: fetch (the sending to /api/upload) is replaced by a fake.
// jsdom has no URL.createObjectURL (local copy of a file, for the thumbnail): replaced too.

const fetchMock = vi.fn()
let copies = 0

beforeEach(() => {
    copies = 0
    vi.stubGlobal("fetch", fetchMock)
    URL.createObjectURL = vi.fn(() => `blob:copie-${++copies}`)
    URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
})

/** Answer of /api/upload */
function answer(status: number, json: object) {
    return Promise.resolve({ ok: status < 400, status, redirected: false, json: async () => json } as Response)
}

/** An image file */
function image(name: string, size = 1000, type = "image/jpeg") {
    return new File([new Uint8Array(size)], name, { type })
}

/** The hidden file field of the group named `label` */
function fileInput(label: string) {
    return screen.getByRole("group", { name: label }).querySelector<HTMLInputElement>("input[type=file]")!
}

/** URLs sent with the form (hidden fields `name`) */
function sentUrls(name: string) {
    return Array.from(document.querySelectorAll<HTMLInputElement>(`input[type=hidden][name=${name}]`)).map((input) => input.value)
}

function renderCover() {
    render(<ImageField label="Image de couverture" name="cover" purpose="property-cover" chooseLabel="Choisir l’image de couverture" />)
}

function renderGallery(max = 3) {
    render(
        <ImageField
            label="Image du logement"
            name="pictures"
            purpose="property-picture"
            max={max}
            chooseLabel="Choisir des images du logement"
            addText="+Ajouter une image"
        />
    )
}

// The messages are read with textContent (and not toHaveTextContent, which turns the
// non-breaking spaces \u00a0 of the French messages into plain spaces): they are checked too

describe("ImageField (images du formulaire)", () => {
    it("le bouton « + » ouvre le choix de fichier, limité aux formats acceptés", async () => {
        const user = userEvent.setup()
        renderCover()
        const click = vi.spyOn(fileInput("Image de couverture"), "click")

        await user.click(screen.getByRole("button", { name: "Choisir l’image de couverture" }))

        expect(click).toHaveBeenCalledOnce()
        expect(fileInput("Image de couverture")).toHaveAttribute("accept", "image/jpeg,image/png,image/webp,image/avif,image/gif")
        expect(fileInput("Image de couverture")).not.toHaveAttribute("multiple")
        // Even hidden, the file field is named by the text above (Wave: "Missing form label").
        // (Its accessible name can't be read here: jsdom gives none to a hidden element)
        const labelId = fileInput("Image de couverture").getAttribute("aria-labelledby")!
        expect(document.getElementById(labelId)).toHaveTextContent("Image de couverture")
    })

    it("image choisie : aperçu et nom tout de suite, envoyée à /api/upload, puis son URL part avec le formulaire", async () => {
        const user = userEvent.setup()
        let finish!: (response: Response) => void
        fetchMock.mockReturnValue(new Promise<Response>((resolve) => (finish = resolve)))
        renderCover()

        await user.upload(fileInput("Image de couverture"), image("salon.jpg"))

        // While it is being sent: thumbnail (local copy), name, no URL yet, the form must wait
        const group = screen.getByRole("group", { name: "Image de couverture" })
        expect(within(group).getByText("salon.jpg")).toBeInTheDocument()
        expect(group.querySelector("img")).toHaveAttribute("src", "blob:copie-1")
        expect(group.querySelector("[data-uploading]")).not.toBeNull()
        expect(sentUrls("cover")).toEqual([])
        const [url, options] = fetchMock.mock.calls[0]
        expect(url).toBe("/api/upload")
        expect((options.body as FormData).get("purpose")).toBe("property-cover")
        expect(((options.body as FormData).get("file") as File).name).toBe("salon.jpg")

        finish(await answer(201, { url: "/uploads/123-salon.jpg" }))

        await waitFor(() => expect(sentUrls("cover")).toEqual(["/uploads/123-salon.jpg"]))
        expect(group.querySelector("[data-uploading]")).toBeNull()
        expect(within(group).getByRole("button", { name: "Supprimer salon.jpg" })).toBeInTheDocument()
    })

    it("refuse un fichier qui n'est pas une image ou trop lourd, sans l'envoyer", async () => {
        const user = userEvent.setup({ applyAccept: false })
        renderCover()

        await user.upload(fileInput("Image de couverture"), new File(["texte"], "notes.txt", { type: "text/plain" }))
        expect(screen.getByRole("alert").textContent).toContain("«\u00a0notes.txt\u00a0» n’est pas une image acceptée")

        await user.upload(fileInput("Image de couverture"), image("enorme.jpg", 4 * 1024 * 1024 + 1))
        expect(screen.getByRole("alert").textContent).toBe("«\u00a0enorme.jpg\u00a0» dépasse 4\u00a0Mo")

        expect(fetchMock).not.toHaveBeenCalled()
        expect(screen.getByRole("button", { name: "Choisir l’image de couverture" })).toBeInTheDocument()
    })

    it("échec de l'envoi : l'image est retirée, avec le message du serveur", async () => {
        const user = userEvent.setup()
        fetchMock.mockReturnValue(answer(403, { error: "Seuls les propriétaires peuvent envoyer des images" }))
        renderCover()

        await user.upload(fileInput("Image de couverture"), image("salon.jpg"))

        expect((await screen.findByRole("alert")).textContent).toBe(
            "«\u00a0salon.jpg\u00a0» n’a pas pu être envoyée\u00a0: Seuls les propriétaires peuvent envoyer des images"
        )
        expect(screen.queryByText("salon.jpg")).not.toBeInTheDocument()
        expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:copie-1")
    })

    it("une seule image de couverture : la nouvelle remplace l'ancienne", async () => {
        const user = userEvent.setup()
        fetchMock.mockReturnValueOnce(answer(201, { url: "/uploads/1.jpg" })).mockReturnValueOnce(answer(201, { url: "/uploads/2.jpg" }))
        renderCover()

        await user.upload(fileInput("Image de couverture"), image("premiere.jpg"))
        await waitFor(() => expect(sentUrls("cover")).toEqual(["/uploads/1.jpg"]))
        await user.upload(fileInput("Image de couverture"), image("seconde.jpg"))

        await waitFor(() => expect(sentUrls("cover")).toEqual(["/uploads/2.jpg"]))
        expect(screen.queryByText("premiere.jpg")).not.toBeInTheDocument()
        expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:copie-1")
    })

    it("images du logement : plusieurs à la fois, dans une liste, jusqu'au maximum", async () => {
        const user = userEvent.setup()
        fetchMock.mockImplementation(async (_url: string, options: RequestInit) =>
            answer(201, { url: `/uploads/${((options.body as FormData).get("file") as File).name}` })
        )
        renderGallery(3)
        expect(fileInput("Image du logement")).toHaveAttribute("multiple")

        await user.upload(fileInput("Image du logement"), [image("a.jpg"), image("b.jpg")])
        await waitFor(() => expect(sentUrls("pictures")).toEqual(["/uploads/a.jpg", "/uploads/b.jpg"]))
        expect(screen.getAllByRole("listitem")).toHaveLength(2)

        // Only 1 place left: the 2nd file is not added
        await user.upload(fileInput("Image du logement"), [image("c.jpg"), image("d.jpg")])
        await waitFor(() => expect(sentUrls("pictures")).toEqual(["/uploads/a.jpg", "/uploads/b.jpg", "/uploads/c.jpg"]))
        expect(screen.getByRole("alert").textContent).toBe("3\u00a0images au maximum")
        expect(fetchMock).toHaveBeenCalledTimes(3)
        // Full: no more "+Ajouter une image"
        expect(screen.queryByRole("button", { name: "+Ajouter une image" })).not.toBeInTheDocument()
    })

    it("plusieurs images : envoyées une par une, dans l'ordre choisi (le backend les trie par heure d'arrivée)", async () => {
        const user = userEvent.setup()
        // The server answers the 1st image last: sent all at once, b.jpg would arrive first
        const pending: Array<() => void> = []
        const received: string[] = []
        fetchMock.mockImplementation(
            (_url: string, options: RequestInit) =>
                new Promise((resolve) => {
                    const name = ((options.body as FormData).get("file") as File).name
                    received.push(name)
                    pending.push(() => resolve(answer(201, { url: `/uploads/${name}` })))
                })
        )
        renderGallery(3)

        await user.upload(fileInput("Image du logement"), [image("a.jpg"), image("b.jpg")])

        // Only a.jpg is being sent: b.jpg waits for its answer
        await waitFor(() => expect(received).toEqual(["a.jpg"]))
        pending.shift()!()
        await waitFor(() => expect(received).toEqual(["a.jpg", "b.jpg"]))
        pending.shift()!()
        await waitFor(() => expect(sentUrls("pictures")).toEqual(["/uploads/a.jpg", "/uploads/b.jpg"]))
    })

    it("« × » retire l'image ; « +Ajouter une image » ouvre le choix de fichier", async () => {
        const user = userEvent.setup()
        fetchMock.mockReturnValue(answer(201, { url: "/uploads/a.jpg" }))
        renderGallery()
        const click = vi.spyOn(fileInput("Image du logement"), "click")

        await user.click(screen.getByRole("button", { name: "+Ajouter une image" }))
        expect(click).toHaveBeenCalledOnce()

        await user.upload(fileInput("Image du logement"), image("a.jpg"))
        await user.click(await screen.findByRole("button", { name: "Supprimer a.jpg" }))

        expect(sentUrls("pictures")).toEqual([])
        expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:copie-1")
        // Empty again: the field and its "+" button
        expect(screen.getByRole("button", { name: "Choisir des images du logement" })).toBeInTheDocument()
    })

    it("champ plein : « +Ajouter une image » disparaît, et revient quand une image est retirée", async () => {
        const user = userEvent.setup()
        fetchMock.mockReturnValue(answer(201, { url: "/uploads/a.jpg" }))
        render(
            <ImageField
                label="Photo de profil"
                name="hostPicture"
                purpose="user-picture"
                chooseLabel="Choisir la photo de profil"
                addText="+Ajouter une image"
            />
        )

        await user.upload(fileInput("Photo de profil"), image("moi.jpg"))
        await screen.findByRole("button", { name: "Supprimer moi.jpg" })
        expect(screen.queryByRole("button", { name: "+Ajouter une image" })).not.toBeInTheDocument()

        await user.click(screen.getByRole("button", { name: "Supprimer moi.jpg" }))
        expect(screen.getByRole("button", { name: "+Ajouter une image" })).toBeInTheDocument()
    })

    it("image déjà là (photo du compte) : affichée avec son nom et envoyée telle quelle", async () => {
        const user = userEvent.setup()
        render(
            <ImageField
                label="Photo de profil"
                name="hostPicture"
                purpose="user-picture"
                chooseLabel="Choisir la photo de profil"
                initial={{ url: "https://exemple.com/lea.jpg", name: "lea.jpg" }}
            />
        )

        expect(screen.getByText("lea.jpg")).toBeInTheDocument()
        expect(sentUrls("hostPicture")).toEqual(["https://exemple.com/lea.jpg"])

        await user.click(screen.getByRole("button", { name: "Supprimer lea.jpg" }))
        expect(sentUrls("hostPicture")).toEqual([])
        // Not a local copy: nothing to free
        expect(URL.revokeObjectURL).not.toHaveBeenCalled()
    })
})
