"use client"

import Form from "next/form"
import { useActionState, useEffect, useRef, useState, type FormEvent } from "react"
import Alert from "@/app/components/Alert/Alert"
import Button from "@/app/components/Button/Button"
import CategoryPicker from "@/app/components/CategoryPicker/CategoryPicker"
import ImageField from "@/app/components/ImageField/ImageField"
import Input from "@/app/components/Input/Input"
import Spinner from "@/app/components/Spinner/Spinner"
import { createPropertyAction, type PropertyFormState } from "@/app/lib/actions"
import { EQUIPMENTS, MAX_PICTURES } from "@/app/lib/property-form"

type AddPropertyFormProps = {
    /**
     * The logged-in user: their name and photo fill "Nom de l’hôte" and "Photo de profil"
     * (left as they are, the user is the host of the property: see createPropertyAction)
     */
    account: { name: string; picture: string | null }
}

/**
 * White card of the mockups: 1 px grey-light line, 10 px corners.
 * Mobile: content 16 px from the edges (15 px + the 1 px line)
 */
const CARD = "rounded-[10px] border border-grey-light bg-white p-[15px]"

/**
 * Desktop, the 2 cards on the right of the first line ("Image…", "Nom de l’hôte"): they share
 * the height of the card on the left (flex-1), their content is centered vertically
 * (48 px above and under it in the mockup), 80 px from the left and right edges
 */
const SIDE_CARD = "flex flex-col justify-center gap-4 lg:flex-1 lg:px-[79px] lg:py-[47px]"

/** File name at the end of a URL: ".../profile-picture-12.jpg" → "profile-picture-12.jpg" */
function fileName(url: string) {
    return decodeURIComponent(url.split("?")[0].split("/").pop() ?? url)
}

/**
 * Form of the "Ajouter une propriété" page (mockups: desktop and mobile).
 * Same way of working as AuthForm: useActionState + the Server Action createPropertyAction,
 * which checks the fields and sends back the errors (shown in an `<Alert>`) and what was typed.
 * Mobile: the 5 cards one under the other, 16 px apart.
 * Desktop (lg:): 2 columns, 16 px apart, 40 px between the 2 lines of cards.
 */
export default function AddPropertyForm({ account }: AddPropertyFormProps) {
    // state: what the action returned (undefined at first, then the error if any).
    // 3rd argument: page where the form is sent if it's submitted before the JavaScript has loaded
    const [state, formAction, isPending] = useActionState(createPropertyAction, undefined, "/property/add")

    // The error closed with the cross (see AuthForm): a new sending gives a new object, shown again
    const [closedState, setClosedState] = useState<PropertyFormState>(undefined)
    // "Ajouter" clicked while images are still being sent: the form waits (message of the page)
    const [waiting, setWaiting] = useState(false)

    // An error appears: it is scrolled into view (the form is long, the button is at the top)
    const alertBlock = useRef<HTMLDivElement>(null)
    useEffect(() => {
        if (state || waiting) alertBlock.current?.scrollIntoView({ block: "nearest" })
    }, [state, waiting])

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        // An image still being sent (ImageField: data-uploading): its URL isn't known yet
        const uploading = event.currentTarget.querySelector("[data-uploading]") !== null
        if (uploading) event.preventDefault()
        setWaiting(uploading)
    }

    const error = state && state !== closedState ? state : undefined

    return (
        <Form action={formAction} onSubmit={handleSubmit}>
            {/* Title and "Ajouter" button on the same line, centered vertically.
                Under "Retour": 26 px (mobile), 40 px (desktop) */}
            <div className="mt-[26px] flex items-center justify-between gap-4 lg:mt-10">
                {/* Inter medium, black: 18 px (mobile), 24 px (desktop). (The h1 of globals.css is red, bold) */}
                <h1 className="text-[18px] leading-[22px] font-medium text-black lg:text-[24px] lg:leading-8">
                    Ajouter une propriété
                </h1>
                {/* px-6: 24 px on each side in the mockups (32 px for .button).
                    While the form is being sent: disabled (no second click), Spinner before the text */}
                <Button type="submit" variant={isPending ? "disabled" : "enable"} className="px-6">
                    {isPending && <Spinner />}
                    Ajouter
                </Button>
            </div>

            {/* Not in the mockups: the error message, between the title and the cards */}
            {(waiting || error) && (
                <div ref={alertBlock} className="mt-4 lg:mt-10">
                    {waiting ? (
                        <Alert
                            variant="info"
                            message={"Patientez\u00a0: les images sont encore en cours d’envoi, puis cliquez de nouveau sur «\u00a0Ajouter\u00a0»."}
                            onClose={() => setWaiting(false)}
                        />
                    ) : (
                        error && <Alert message={error.message} errors={error.errors} onClose={() => setClosedState(error)} />
                    )}
                </div>
            )}

            {/* Cards: 16 px (mobile), 40 px (desktop) under the title */}
            <div className="mt-4 flex flex-col gap-4 lg:mt-10 lg:grid lg:grid-cols-2 lg:gap-x-4 lg:gap-y-10">
                {/* 1. The property. Desktop: 80 px from the edges (this card sets the height of the line).
                    defaultValue: after an error, the fields are filled again with what was typed */}
                <div className={`${CARD} flex flex-col gap-4 lg:p-[79px]`}>
                    <Input
                        label="Titre de la propriété"
                        name="title"
                        placeholder={"Ex\u00a0: Appartement cosy au coeur de paris"}
                        required
                        defaultValue={state?.values.title}
                    />
                    <Input
                        variant="text_long"
                        label="Description"
                        name="description"
                        placeholder="Décrivez votre propriété en détail..."
                        required
                        defaultValue={state?.values.description}
                    />
                    <Input
                        label="Code postal"
                        name="postalCode"
                        inputMode="numeric"
                        maxLength={5}
                        autoComplete="postal-code"
                        required
                        defaultValue={state?.values.postalCode}
                    />
                    <Input label="Localisation" name="location" required defaultValue={state?.values.location} />
                    {/* Not in the mockups: the price is required by the backlog
                        (without it, the backend puts 80 € per night) */}
                    <Input
                        label="Prix par nuit (€)"
                        name="price"
                        inputMode="decimal"
                        required
                        defaultValue={state?.values.price}
                    />
                </div>

                {/* 2 and 3. Desktop: one above the other, on the right of the first card */}
                <div className="flex flex-col gap-4">
                    <div className={`${CARD} ${SIDE_CARD}`}>
                        <ImageField
                            label="Image de couverture"
                            name="cover"
                            purpose="property-cover"
                            chooseLabel="Choisir l’image de couverture"
                        />
                        <ImageField
                            label="Image du logement"
                            name="pictures"
                            purpose="property-picture"
                            max={MAX_PICTURES}
                            chooseLabel="Choisir des images du logement"
                            addText="+Ajouter une image"
                        />
                    </div>

                    <div className={`${CARD} ${SIDE_CARD}`}>
                        <Input
                            label="Nom de l’hôte"
                            name="hostName"
                            autoComplete="name"
                            required
                            defaultValue={state?.values.hostName ?? account.name}
                        />
                        {/* One photo only: no "+Ajouter une image" under it (it is in the mockup,
                            removed on purpose). The "+" chooses it, the "×" removes it */}
                        <ImageField
                            label="Photo de profil"
                            name="hostPicture"
                            purpose="user-picture"
                            chooseLabel="Choisir la photo de profil"
                            initial={account.picture ? { url: account.picture, name: fileName(account.picture) } : null}
                        />
                    </div>
                </div>

                {/* 4. Equipments. Desktop: as tall as its content (self-start), 80 px from the edges,
                    20 px on the right: the 2 columns of 230 px + 16 px take 476 px (mockup) */}
                <div className={`${CARD} lg:self-start lg:py-[79px] lg:pr-[19px] lg:pl-[79px]`}>
                    {/* fieldset + legend: screen readers say "Équipements" before each box */}
                    <fieldset>
                        <legend className="input-label">Équipements</legend>
                        {/* 2 columns (in the order of the mockup, line by line): 140 px (mobile),
                            230 px (desktop), narrower if the screen is. 8 px between 2 lines */}
                        <div className="mt-4 grid grid-cols-[repeat(2,minmax(0,140px))] gap-x-4 gap-y-2 lg:grid-cols-[repeat(2,minmax(0,230px))]">
                            {EQUIPMENTS.map((equipment) => (
                                <Input
                                    key={equipment}
                                    variant="checkbox"
                                    name="equipments"
                                    value={equipment}
                                    label={equipment}
                                    defaultChecked={state?.values.equipments.includes(equipment)}
                                />
                            ))}
                        </div>
                    </fieldset>
                </div>

                {/* 5. Categories (the tags of the property) */}
                <div className={`${CARD} lg:self-start lg:p-[79px]`}>
                    <CategoryPicker />
                </div>
            </div>
        </Form>
    )
}
