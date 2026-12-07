import { NextResponse } from "next/server"
import { uploadImage } from "@/app/lib/api"
import { imageFileError } from "@/app/lib/property-form"
import type { UploadPurpose } from "@/app/lib/types"

// ============================================================================
//  POST /api/upload: sends ONE image of the "Ajouter une propriété" form to the backend
//  (or to the mock), and answers { url } (to put in cover, pictures or the host's picture).
//
//  Why a Route Handler and not the Server Action of the form?
//  A Server Action refuses a request bigger than 1 MB (Next.js default, set in next.config.ts:
//  we don't change it). A phone photo is often bigger. A Route Handler has no such limit,
//  so each image is sent here as soon as it is chosen, and the form only sends their URLs.
//  The browser can't call the backend itself: the token is in an httpOnly cookie
//  (JavaScript can't read it). Here, on the server, api.ts reads it and sends it.
// ============================================================================

const PURPOSES: UploadPurpose[] = ["property-cover", "property-picture", "user-picture"]

/** Error answer: { error } in French, with its HTTP code */
function fail(status: number, error: string) {
    return NextResponse.json({ error }, { status })
}

/**
 * Receives one image (form fields "file" and "purpose"), checks it, sends it to the backend.
 * @param request - multipart/form-data request sent by ImageField
 * @returns 201 { url } or 4xx / 5xx { error } (message in French)
 */
export async function POST(request: Request) {
    // The form sent by the page: file (the image) + purpose (what it is for)
    let formData: FormData
    try {
        formData = await request.formData()
    } catch {
        return fail(400, "Aucune image reçue")
    }
    const file = formData.get("file")
    const purpose = formData.get("purpose")

    if (!(file instanceof File) || file.size === 0) return fail(400, "Aucune image reçue")
    // Same checks as the page (format, size): the page can be bypassed
    const problem = imageFileError(file)
    if (problem) return fail(400, problem)

    // The backend checks the token and the role (owner or admin).
    // A refused token (expired): api.ts sends to /login?expired=1 (redirect: the page follows it)
    const response = await uploadImage(
        file,
        PURPOSES.includes(purpose as UploadPurpose) ? (purpose as UploadPurpose) : undefined
    )
    if (!response.success) return fail(response.status || 502, response.message)

    // The URL as the backend gives it ("/uploads/…"): it is saved as it is with the property,
    // api.ts adds URL_API in front when it is displayed
    return NextResponse.json({ url: response.data.url }, { status: 201 })
}
