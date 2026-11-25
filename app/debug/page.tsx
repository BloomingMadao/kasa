import Button from "@/app/components/Button/Button"
import Input from "@/app/components/Input/Input"

// Sandbox page to try the components (not a page of the site)
export default function Debug() {
    return (
        // <main>: the main content of the page (one per page, screen readers can jump to it)
        <main className="flex flex-col items-center gap-5 p-5">
            <Button>Ajouter un logement</Button>
            <Button variant="disabled">test</Button>

            {/* Input takes the width of its container: here the mockup widths */}
            <Input label="test" placeholder="test" className="max-w-[230px]" />
            <Input variant="text_long" label="test" placeholder="test long" className="max-w-[240px]" />
        </main>
    )
}