"use client"

import { useState } from "react"
import Button from "@/app/components/Button/Button"
import Input from "@/app/components/Input/Input"
import Tag from "@/app/components/Tag/Tag"
import Loader from "@/app/components/Loader/Loader"
import CardProperty from "@/app/components/CardProperty/CardProperty"
import { FavoritesProvider } from "@/app/context/FavoritesContext"
import type { Property } from "@/app/lib/types"

/** Property to try CardProperty: the "Appartement cosy" of the data, at 100 € like the mockup */
const SAMPLE_PROPERTY: Property = {
    id: "c67ab8a7",
    slug: "appartement-cosy",
    title: "Appartement cosy",
    location: "Ile de France - Paris 17e",
    price_per_night: 100,
    cover: "https://s3-eu-west-1.amazonaws.com/course.oc-static.com/projects/front-end-kasa-project/accommodation-20-1.jpg",
}

/**
 * Sandbox page to try the components (not a page of the site).
 * "use client": the page keeps a state (the list of equipments) and passes functions
 * (onDelete) to the components. A Server Component can do neither.
 */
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

            {/* Property cards at the mockup width (355 px).
                FavoritesProvider: the hearts need it (this page is not in (protected), which has it).
                userId={null}: list "kasa-favorites" of localStorage, separate from the accounts' lists.
                The 2 cards are the same property: a click on one heart changes both (shared Context) */}
            <FavoritesProvider userId={null}>
                <div className="flex flex-wrap justify-center gap-5">
                    <div className="w-[355px]">
                        <CardProperty property={SAMPLE_PROPERTY} />
                    </div>
                    <div className="w-[355px]">
                        <CardProperty property={SAMPLE_PROPERTY} />
                    </div>
                </div>
            </FavoritesProvider>
        </main>
    )
}