"use client"
import { useRef, useState } from "react"
import Input from "@/app/components/Input/Input"
import { CATEGORIES, MAX_TAG_LENGTH } from "@/app/lib/property-form"

/**
 * "Catégories" block of the "Ajouter une propriété" form (mockup):
 * - the categories, as grey tags (.tag): a click selects / unselects one (aria-pressed).
 *   Selected: red-main background, white text (not in the mockup, like the red heart of a favorite)
 * - "Ajouter une catégorie personnalisée": field + "+" button (Input "add_image"), Enter does the same.
 *   The new category is added at the end of the list, already selected.
 * Each selected category is sent with the form in a hidden field name="tags".
 */
export default function CategoryPicker() {
    // All the tags shown: the categories of the list + the ones added by the host
    const [tags, setTags] = useState<string[]>([...CATEGORIES])
    const [selected, setSelected] = useState<string[]>([])
    const [text, setText] = useState("")
    // Read by screen readers after an addition (the new tag is not where the focus is)
    const [announce, setAnnounce] = useState("")
    const fieldBlock = useRef<HTMLDivElement>(null)

    function toggle(tag: string) {
        setSelected((current) => (current.includes(tag) ? current.filter((other) => other !== tag) : [...current, tag]))
    }

    function add() {
        // Spaces around removed, several spaces in a row → one
        const tag = text.trim().replace(/\s+/g, " ")
        // Nothing typed ("+Ajouter un tag" clicked first): the cursor goes in the field
        if (!tag) {
            fieldBlock.current?.querySelector("input")?.focus()
            return
        }
        // Already in the list (upper / lower case ignored): it is only selected
        const existing = tags.find((other) => other.toLocaleLowerCase("fr") === tag.toLocaleLowerCase("fr"))
        if (!existing) setTags((current) => [...current, tag])
        const added = existing ?? tag
        setSelected((current) => (current.includes(added) ? current : [...current, added]))
        setText("")
        setAnnounce(`Catégorie «\u00a0${added}\u00a0» sélectionnée`)
    }

    return (
        // fieldset + legend: screen readers say "Catégories" before the tags and the field
        <fieldset>
            <legend className="input-label">Catégories</legend>

            {/* 16 px under the title. Mockups: 4 px between 2 tags and 6 px between 2 lines
                on mobile, the opposite on desktop */}
            <ul className="mt-4 flex flex-wrap gap-x-1 gap-y-1.5 lg:gap-x-1.5 lg:gap-y-1">
                {tags.map((tag) => {
                    const isSelected = selected.includes(tag)
                    return (
                        <li key={tag}>
                            <button
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => toggle(tag)}
                                className="tag cursor-pointer transition-colors not-aria-pressed:hover:text-black aria-pressed:bg-red-main aria-pressed:text-white aria-pressed:hover:bg-orange-dark"
                            >
                                {tag}
                            </button>
                            {isSelected && <input type="hidden" name="tags" value={tag} />}
                        </li>
                    )
                })}
            </ul>

            {/* 16 px under the tags. The red text button 4 px under the field */}
            <div ref={fieldBlock} className="mt-4 flex flex-col gap-1">
                <Input
                    variant="add_image"
                    label="Ajouter une catégorie personnalisée"
                    placeholder="Nouveau tag"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    maxLength={MAX_TAG_LENGTH}
                    onAdd={add}
                    actionLabel="Ajouter la catégorie"
                />
                <button type="button" onClick={add} className="w-fit cursor-pointer text-[14px] leading-5 text-red-main hover:font-bold">
                    +Ajouter un tag
                </button>
            </div>

            <p aria-live="polite" className="sr-only">{announce}</p>
        </fieldset>
    )
}
