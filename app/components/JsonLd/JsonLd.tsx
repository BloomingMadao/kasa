type JsonLdProps = {
    /** The schema.org object to show, e.g. propertyJsonLd(property) (see app/lib/structured-data.ts) */
    data: object
}

/**
 * Structured data of a page (schema.org), in JSON-LD: read by search engines, invisible on screen.
 * As in the Next.js JSON-LD guide:
 * - a native `<script>` (not next/script): it is data, not code to run;
 * - replace(/</g, "\\u003c"): a text containing "`</script>`" (a description typed by an owner…)
 *   can't close the tag and add HTML to the page (XSS). JSON reads < back as "<".
 * No "use client": rendered on the server, it is in the HTML that search engines receive.
 */
export default function JsonLd({ data }: JsonLdProps) {
    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
        />
    )
}
