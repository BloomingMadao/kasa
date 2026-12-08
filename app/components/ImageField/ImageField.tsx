"use client"
import Image from "next/image"
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react"
import Icon from "@/app/components/Icon/Icon"
import Spinner from "@/app/components/Spinner/Spinner"
import { IMAGE_TYPES, imageFileError } from "@/app/lib/property-form"
import type { UploadPurpose } from "@/app/lib/types"
import { NETWORK_ERROR_MESSAGE } from "@/app/lib/utils"

/** An image of the field */
type ImageItem = {
    /** Unique key of the image in the list (React key) */
    key: string
    /** file name, shown in the field */
    name: string
    /** what the thumbnail shows: a local copy of the file ("blob:…") or its URL */
    preview: string
    /** URL given by /api/upload (null while the image is being sent) */
    url: string | null
}

type ImageFieldProps = {
    /** Text above the field, e.g. "Image de couverture" */
    label: string
    /** Name of the hidden fields sent with the form (one per image): "cover", "pictures"… */
    name: string
    /** What the image is for (the backend keeps it with the file) */
    purpose: UploadPurpose
    /** 1 (default): one image, a new one replaces it. More: a list of images (up to max) */
    max?: number
    /** Name of the "+" button for screen readers (it has no text), e.g. "Choisir l'image de couverture" */
    chooseLabel: string
    /**
     * Red text button under the field (mockup: "+Ajouter une image"), shown while there is room
     * for an image. None if not given
     */
    addText?: string
    /** Image already there when the page opens (e.g. the photo of the account) */
    initial?: { url: string; name: string } | null
}

/** Sends one image to /api/upload. Answers its URL, or the message to show */
async function sendImage(file: File, purpose: UploadPurpose): Promise<{ url: string } | { error: string }> {
    const body = new FormData()
    body.append("file", file)
    body.append("purpose", purpose)
    try {
        const response = await fetch("/api/upload", { method: "POST", body })
        // The backend refused the token (expired): the server sent us to the login page
        if (response.redirected) {
            window.location.assign(response.url)
            return { error: "Votre session a expiré" }
        }
        const json: { url?: string; error?: string } = await response.json()
        if (response.ok && json.url) return { url: json.url }
        return { error: json.error ?? NETWORK_ERROR_MESSAGE }
    } catch {
        return { error: NETWORK_ERROR_MESSAGE }
    }
}

/**
 * Image field of the "Ajouter une propriété" form (mockup: field + red "+" button,
 * like the "add_image" variant of Input). The images are sent as soon as they are chosen
 * (see app/api/upload/route.ts), the form only sends their URLs (hidden fields).
 * - Empty: the field and the "+" button open the file chooser of the computer / phone
 * - With an image: a thumbnail (backlog: "Aperçu des images") and the file name in the field,
 *   and a red "×" to remove it (like the "delete_image" variant of Input)
 * - While an image is being sent: thumbnail faded, spinner instead of the "×".
 *   data-uploading: the form checks it to wait for the end of the sending (AddPropertyForm)
 */
export default function ImageField({ label, name, purpose, max = 1, chooseLabel, addText, initial = null }: ImageFieldProps) {
    const labelId = useId()
    const fileInput = useRef<HTMLInputElement>(null)
    const [items, setItems] = useState<ImageItem[]>(() =>
        initial ? [{ key: "initial", name: initial.name, preview: initial.url, url: initial.url }] : []
    )
    const [errors, setErrors] = useState<string[]>([])

    // The local copies of the files ("blob:…" URLs) take memory: freed when the image
    // is removed, and when the page is left (all those still there)
    const localCopies = useRef(new Set<string>())
    useEffect(() => {
        const copies = localCopies.current
        return () => copies.forEach((copy) => URL.revokeObjectURL(copy))
    }, [])

    function free(item: ImageItem) {
        if (localCopies.current.delete(item.preview)) URL.revokeObjectURL(item.preview)
    }

    function open() {
        fileInput.current?.click()
    }

    function remove(item: ImageItem) {
        free(item)
        setItems((current) => current.filter((other) => other.key !== item.key))
    }

    async function choose(event: ChangeEvent<HTMLInputElement>) {
        const files = Array.from(event.target.files ?? [])
        // Empty again: the same file can be chosen again later (otherwise "change" doesn't fire)
        event.target.value = ""
        if (files.length === 0) return

        // Limits (backlog: "Limite de taille/fichiers"): number of images, then format and size
        const problems: string[] = []
        const room = max === 1 ? 1 : max - items.length
        if (files.length > room) problems.push(`${max}\u00a0images au maximum`)
        const accepted = files.slice(0, Math.max(room, 0)).filter((file) => {
            const problem = imageFileError(file)
            if (problem) problems.push(problem)
            return problem === null
        })
        setErrors(problems)
        if (accepted.length === 0) return

        // Shown at once, with a local copy of the file as thumbnail
        const added: ImageItem[] = accepted.map((file) => {
            const preview = URL.createObjectURL(file)
            localCopies.current.add(preview)
            return { key: preview, name: file.name, preview, url: null }
        })
        if (max === 1) items.forEach(free)
        setItems((current) => (max === 1 ? added : [...current, ...added]))

        // Sent to the server ONE AFTER THE OTHER, in the order chosen: the backend names each file
        // with the time it arrives ("1796741216853-….jpg") and returns the photos of a property
        // sorted by this name. Sent all at once, the first one to arrive came first in the gallery,
        // whatever the order chosen. Its URL is kept, or the image is removed with a message
        for (const [index, file] of accepted.entries()) {
            const item = added[index]
            const result = await sendImage(file, purpose)
            if ("url" in result) {
                setItems((current) => current.map((other) => (other.key === item.key ? { ...other, url: result.url } : other)))
            } else {
                free(item)
                setItems((current) => current.filter((other) => other.key !== item.key))
                setErrors((current) => [...current, `«\u00a0${file.name}\u00a0» n’a pas pu être envoyée\u00a0: ${result.error}`])
            }
        }
    }

    // Several images: a list (screen readers say how many there are)
    const List = max > 1 ? "ul" : "div"
    const Row = max > 1 ? "li" : "div"

    return (
        // group + aria-labelledby: the text above names the whole field for screen readers.
        // .input: 4 px between the text, the field and the red text button (mockup)
        <div role="group" aria-labelledby={labelId} className="input">
            <p id={labelId} className="input-label">{label}</p>

            {items.length === 0 ? (
                // Empty field + "+" button, 8 px apart (mockup).
                // The field is only a target for the mouse (aria-hidden): the keyboard uses the button
                <div className="flex items-center gap-2">
                    <div aria-hidden="true" onClick={open} className="input-field cursor-pointer" />
                    <button type="button" onClick={open} aria-label={chooseLabel} className="input-add">
                        <Icon name="plus" color="current" width={12} height={12} />
                    </button>
                </div>
            ) : (
                <List className="flex flex-col gap-2">
                    {items.map((item) => (
                        <Row
                            key={item.key}
                            data-uploading={item.url === null ? "true" : undefined}
                            className="flex items-center gap-2"
                        >
                            {/* Thumbnail: 28 px square, 6 px from the edges of the 40 px field.
                                unoptimized: a "blob:" copy can't go through the Next.js optimizer
                                (and a 28 px image doesn't need it). alt="": the name is next to it */}
                            <div className="input-field flex items-center gap-2 pl-[5px]">
                                <Image
                                    src={item.preview}
                                    alt=""
                                    width={28}
                                    height={28}
                                    unoptimized
                                    className={`size-7 shrink-0 rounded-[3px] object-cover ${item.url === null ? "opacity-50" : ""}`}
                                />
                                <span className="min-w-0 truncate">{item.name}</span>
                            </div>

                            {item.url === null ? (
                                <span className="flex size-[37px] shrink-0 items-center justify-center text-red-main">
                                    <Spinner />
                                    <span className="sr-only">Envoi de {item.name} en cours</span>
                                </span>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => remove(item)}
                                        aria-label={`Supprimer ${item.name}`}
                                        className="input-delete"
                                    >
                                        <Icon name="close" color="current" width={10} height={10} />
                                    </button>
                                    {/* Sent with the form: the URL of the image */}
                                    <input type="hidden" name={name} value={item.url} />
                                </>
                            )}
                        </Row>
                    ))}
                </List>
            )}

            {/* Red text, Inter 14 px (mockup). Bold on hover, like the links of the site.
                Hidden when the field is full (e.g. "Photo de profil" with its photo): no image can
                be added; to change it, the "×" removes it, then "+" or this text chooses another */}
            {addText && items.length < max && (
                <button type="button" onClick={open} className="w-fit cursor-pointer text-left text-[14px] leading-5 text-red-main hover:font-bold">
                    {addText}
                </button>
            )}

            {/* The real file field, hidden: the buttons above open it.
                accept: the file chooser only shows the accepted formats.
                aria-labelledby: named by the text above, like every form field (Wave: "Missing form label") */}
            <input
                ref={fileInput}
                type="file"
                aria-labelledby={labelId}
                accept={IMAGE_TYPES.join(",")}
                multiple={max > 1}
                hidden
                onChange={choose}
            />

            {/* role="alert": screen readers read the message at once */}
            {errors.length > 0 && (
                <div role="alert" className="text-[12px] leading-4 text-red-main">
                    {errors.map((error) => (
                        <p key={error}>{error}</p>
                    ))}
                </div>
            )}
        </div>
    )
}
