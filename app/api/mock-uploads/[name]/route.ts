import { getMockImage } from "@/app/lib/mock-api"

// ============================================================================
//  GET /api/mock-uploads/<file name>: shows an image "uploaded" in mock mode (USE_MOCK=true).
//  The real backend serves its images itself (URL_API/uploads/…): this route exists only
//  for the mock, which keeps the images in the memory of the server (uploadImage in mock-api.ts).
//  That's why it imports mock-api.ts directly (the pages go through api.ts).
//  An image is lost when the server restarts (on Vercel: when the instance changes): 404,
//  like a deleted file on the real backend.
// ============================================================================

/**
 * Answers the image kept by the mock under this file name (404 if unknown).
 * @param params - { name }: the file name, e.g. "1796476764777-17f7e4d3.jpg"
 */
export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
    const { name } = await params
    const image = getMockImage(name)
    if (!image) return new Response("Image introuvable", { status: 404 })

    return new Response(image.bytes, {
        headers: {
            "Content-Type": image.type,
            // The browser must not guess another format (e.g. run a file as a script)
            "X-Content-Type-Options": "nosniff",
            // A file name is never reused (date + random characters): the image never changes
            "Cache-Control": "public, max-age=31536000, immutable",
        },
    })
}
