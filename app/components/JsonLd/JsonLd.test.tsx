import { describe, expect, it } from "vitest"
import { render } from "@testing-library/react"
import JsonLd from "./JsonLd"

// Unit tests of JsonLd: the <script> of the structured data (schema.org)

/** The <script type="application/ld+json"> rendered */
function renderScript(data: object) {
    const { container } = render(<JsonLd data={data} />)
    return container.querySelector('script[type="application/ld+json"]')
}

describe("JsonLd", () => {
    it("écrit les données en JSON dans un <script type=\"application/ld+json\">", () => {
        const data = { "@context": "https://schema.org", "@type": "Organization", name: "Kasa" }

        const script = renderScript(data)

        expect(script).toBeInTheDocument()
        expect(JSON.parse(script?.textContent ?? "")).toEqual(data)
    })

    it("un texte avec « </script> » ne peut pas fermer la balise (faille XSS), et se relit à l'identique", () => {
        // e.g. a description typed by an owner
        const data = { description: 'Super </script><script>alert("piège")</script> logement' }

        const script = renderScript(data)

        // No "<" left in the script: the browser can't see a closing tag
        expect(script?.textContent).not.toContain("<")
        // JSON reads < back as "<": search engines get the real text
        expect(JSON.parse(script?.textContent ?? "")).toEqual(data)
    })
})
