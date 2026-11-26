import type { ChangeEvent, ReactNode } from "react"

type BaseProps = {
    // Form field name and value, sent with the form when the box is checked
    // (e.g. name="equipments" value="wifi")
    name?: string
    value?: string
    // Controlled box: checked + onChange (the parent component keeps the state)...
    checked?: boolean
    onChange?: (event: ChangeEvent<HTMLInputElement>) => void
    // ...or uncontrolled box: defaultChecked only (the browser keeps the state)
    defaultChecked?: boolean
    // The form can't be sent while the box is unchecked (e.g. "J'accepte les conditions…"):
    // the browser shows its own message on the box
    required?: boolean
    // Extra classes on the outer element (e.g. margins)
    className?: string
}

// Box with a visible text: the text is clickable too (<label>)...
type TextCheckBoxProps = BaseProps & {
    children: ReactNode
    "aria-label"?: string
}

// ...or box alone: aria-label is required (screen readers have no text to read)
type BoxOnlyCheckBoxProps = BaseProps & {
    children?: undefined
    "aria-label": string
}

type CheckBoxProps = TextCheckBoxProps | BoxOnlyCheckBoxProps

// No "use client": without hooks, this component works in Server and Client Components.
// (onChange can only be passed from a Client Component.)
export default function CheckBox({
    children,
    name,
    value,
    checked,
    onChange,
    defaultChecked,
    required,
    className = "",
    "aria-label": ariaLabel,
}: CheckBoxProps) {
    const hasText = children !== undefined

    // A real <input type="checkbox">: keyboard (Tab, Space), forms and screen readers
    // work with no extra code. Its look comes from .checkbox (globals.css)
    const box = (
        <input
            type="checkbox"
            name={name}
            value={value}
            checked={checked}
            onChange={onChange}
            defaultChecked={defaultChecked}
            required={required}
            aria-label={ariaLabel}
            className={hasText ? "checkbox" : `checkbox ${className}`}
        />
    )

    if (!hasText) return box

    return (
        <label className={`checkbox-label ${className}`}>
            {box}
            {children}
        </label>
    )
}
