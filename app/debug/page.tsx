"use client"

import { useState } from "react"
import Button from "@/app/components/Button/Button"
import Input from "@/app/components/Input/Input"
import Tag from "@/app/components/Tag/Tag"
import Loader from "@/app/components/Loader/Loader"

// Sandbox page to try the components (not a page of the site).
// "use client": the page keeps a state (the list of equipments) and passes functions
// (onDelete) to the components. A Server Component can do neither.
export default function Debug() {
    // List of equipments shown as tags; removing one updates the list, so React redraws it
    const [equipments, setEquipments] = useState(["Wi-Fi", "Cuisine équipée", "Parking"])

    function removeEquipment(name: string) {
        setEquipments(equipments.filter((equipment) => equipment !== name))
    }

    return (
        // <main>: the main content of the page (one per page, screen readers can jump to it)
        <main className="flex flex-col items-center gap-5 p-5">
            <Button>Ajouter un logement</Button>
            <Button variant="disabled">test</Button>

            {/* Input takes the width of its container: here the mockup widths */}
            <Input label="test" placeholder="test" className="max-w-[230px]" />
            <Input variant="text_long" label="test" placeholder="test long" className="max-w-[240px]" />
            <Input variant="text" type="password" label="test mot de passe" placeholder="Mot de passe" className="max-w-[240px]" required/>

            <Tag>Test</Tag>

            {/* One removable tag per equipment (key: a value that never changes for this tag) */}
            <ul className="flex flex-wrap gap-2.5">
                {equipments.map((equipment) => (
                    <li key={equipment}>
                        <Tag onDelete={() => removeEquipment(equipment)}>{equipment}</Tag>
                    </li>
                ))}
            </ul>

            {/* Loading indicator (also shown by app/(protected)/loading.tsx while a page loads) */}
            <Loader />
        </main>
    )
}