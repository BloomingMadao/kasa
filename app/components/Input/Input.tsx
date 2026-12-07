"use client"

import { useId, type ChangeEvent, type KeyboardEvent, type ReactNode } from "react"
import CheckBox from "@/app/components/CheckBox/CheckBox"
import Icon from "@/app/components/Icon/Icon"

// Variant names = the "Property 1" values of the Figma "Form" component:
// Text, text_long, add_image, delete_image, Checkbox

/** Props shared by the 4 field variants (label above a text field) */
type FieldBaseProps = {
    /** Text shown above the field (also read by screen readers) */
    label: string
    /** Form field name, e.g. name="title" */
    name?: string
    /** "Aide contextuelle" of the mockup: grey text shown while the field is empty */
    placeholder?: string
    /** Controlled field: value + onChange (the parent component keeps the text)... */
    value?: string
    /** ...or uncontrolled field: defaultValue only (the browser keeps the text) */
    defaultValue?: string
    /** The form can't be sent while the field is empty (message of the browser) */
    required?: boolean
    /**
     * Lets the browser and password managers fill in the field:
     * "email", "name", "current-password" (login), "new-password" (sign up)…
     */
    autoComplete?: string
    /** Extra classes on the outer element (e.g. width, margins) */
    className?: string
}

/** Props shared by the 3 one-line variants (Text, add_image, delete_image) */
type OneLineProps = FieldBaseProps & {
    /** "url" for an image address: phone keyboard with "/" and ".com", and the browser checks the format */
    type?: "text" | "email" | "password" | "url" | "number"
    /**
     * Keyboard of the phone: "numeric" (digits only, e.g. a postal code), "decimal" (digits and
     * a comma, e.g. a price). Unlike type="number", the field stays a text: no arrows, no "e"
     */
    inputMode?: "text" | "numeric" | "decimal"
    /** Most characters that can be typed (e.g. 5 for a postal code) */
    maxLength?: number
    /** Called at each key typed (controlled field) */
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void
}

/** Text: one-line field (default) */
type TextInputProps = OneLineProps & {
    /** One-line field (default): "Text" in Figma */
    variant?: "text"
}

/** text_long: multi-line field (the user can make it taller) */
type TextLongInputProps = FieldBaseProps & {
    /** Multi-line field (`<textarea>`, 120 px high): "text_long" in Figma */
    variant: "text_long"
    /** Called at each key typed (controlled field) */
    onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void
}

/** add_image: field + red "+" button (e.g. add an image). Enter in the field does the same. */
type AddImageInputProps = OneLineProps & {
    /** Field + red "+" button: "add_image" in Figma */
    variant: "add_image"
    /** Called by the "+" button and by Enter in the field */
    onAdd: () => void
    /** Name of the "+" button for screen readers, e.g. "Ajouter l'image" */
    actionLabel: string
}

/** delete_image: field + red "×" button (e.g. remove an image) */
type DeleteImageInputProps = OneLineProps & {
    /** Field + red "×" button: "delete_image" in Figma */
    variant: "delete_image"
    /** Called by the "×" button */
    onDelete: () => void
    /** Name of the "×" button for screen readers, e.g. "Supprimer l'image 2" */
    actionLabel: string
}

/** Checkbox: box + its text on the right (CheckBox component) */
type CheckboxInputProps = {
    /** Box + its text (CheckBox component): "Checkbox" in Figma */
    variant: "checkbox"
    /**
     * Text on the right of the box: plain text ("Wifi"), or text with a link
     * (e.g. "J'accepte les `<Link>conditions générales d'utilisation</Link>`")
     */
    label: ReactNode
    /** Form field name, e.g. name="equipments" */
    name?: string
    /** Value sent with the form when the box is checked, e.g. value="wifi" */
    value?: string
    /** Controlled box: checked + onChange (the parent component keeps the state)... */
    checked?: boolean
    /** ...or uncontrolled box: defaultChecked only (the browser keeps the state) */
    defaultChecked?: boolean
    /** The form can't be sent while the box is unchecked */
    required?: boolean
    /** Called when the box is checked / unchecked */
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void
    /** Extra classes on the outer element */
    className?: string
}

type InputProps =
    | TextInputProps
    | TextLongInputProps
    | AddImageInputProps
    | DeleteImageInputProps
    | CheckboxInputProps

/**
 * "use client": useId() and the Enter key handling of the "add_image" variant.
 * (onChange, onAdd and onDelete can only be passed from a Client Component.)
 */
export default function Input(props: InputProps) {
    // Unique id that links the <label> to its field: a click on the label focuses the field,
    // and screen readers read the label when the field gets the focus
    const id = useId()

    if (props.variant === "checkbox") {
        // input-checkbox: the 25 px high row of the mockup, box 10 px from the left edge
        return (
            <CheckBox
                name={props.name}
                value={props.value}
                checked={props.checked}
                defaultChecked={props.defaultChecked}
                required={props.required}
                onChange={props.onChange}
                className={`input-checkbox ${props.className ?? ""}`}
            >
                {props.label}
            </CheckBox>
        )
    }

    // add_image: Enter adds the item instead of sending the whole form
    function addOnEnter(event: KeyboardEvent<HTMLInputElement>) {
        if (props.variant === "add_image" && event.key === "Enter") {
            event.preventDefault()
            props.onAdd()
        }
    }

    // Attributes shared by <input> and <textarea>
    const fieldProps = {
        id,
        name: props.name,
        placeholder: props.placeholder,
        value: props.value,
        defaultValue: props.defaultValue,
        required: props.required,
        autoComplete: props.autoComplete,
    }

    const field =
        props.variant === "text_long" ? (
            <textarea {...fieldProps} onChange={props.onChange} className="input-field input-textarea" />
        ) : (
            <input
                {...fieldProps}
                type={props.type ?? "text"}
                inputMode={props.inputMode}
                maxLength={props.maxLength}
                onChange={props.onChange}
                onKeyDown={props.variant === "add_image" ? addOnEnter : undefined}
                className="input-field"
            />
        )

    return (
        <div className={`input ${props.className ?? ""}`}>
            <label htmlFor={id} className="input-label">{props.label}</label>

            {props.variant === "add_image" || props.variant === "delete_image" ? (
                // Field + 37 px button, 8 px apart (mockup of the "Ajouter une propriété" page:
                // the Form component of Figma has 5 px). The field takes the remaining width
                <div className="flex items-center gap-2">
                    {field}
                    {props.variant === "add_image" ? (
                        <button type="button" onClick={props.onAdd} aria-label={props.actionLabel} className="input-add">
                            <Icon name="plus" color="current" width={12} height={12} />
                        </button>
                    ) : (
                        <button type="button" onClick={props.onDelete} aria-label={props.actionLabel} className="input-delete">
                            <Icon name="close" color="current" width={10} height={10} />
                        </button>
                    )}
                </div>
            ) : (
                field
            )}
        </div>
    )
}