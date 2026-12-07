import Link from "next/link"
import type { ReactNode } from "react"
import Icon, { type IconColor, type IconName } from "@/app/components/Icon/Icon"

type BaseProps = {
    /** Icon of /public/Icons, shown before the text (or alone) */
    icon?: IconName
    /**
     * Icon color: "current" = same color as the button's text (white).
     * When the button is disabled, the icon is black like in the mockup (see .button:disabled)
     */
    iconColor?: IconColor
    /**
     * "disabled": grey button that can't be clicked (native disabled attribute)
     * "secondary": same grey look, but clickable (e.g. "Retour aux annonces")
     */
    variant?: "enable" | "disabled" | "secondary"
    /**
     * With href, the button is a link (`<Link>`) to this page: to go to another page,
     * use href rather than onClick. type, onClick and "disabled" are then not used
     * (a link can't be disabled).
     */
    href?: string
    /** HTML type: "button" by default, "submit" to send a form */
    type?: "button" | "submit" | "reset"
    /** Called on click (button only, not with href) */
    onClick?: () => void
    /** Extra classes (e.g. width: w-full) */
    className?: string
}

/** Text button, with or without an icon... */
type TextButtonProps = BaseProps & {
    /** Text of the button */
    children: ReactNode
    /** Name for screen readers, if the text alone isn't clear enough */
    "aria-label"?: string
}

/** ...or icon-only button: aria-label is required (screen readers have no text to read) */
type IconButtonProps = BaseProps & {
    /** No text */
    children?: undefined
    /** The icon, required without text */
    icon: IconName
    /** Name for screen readers (required), e.g. "Envoyer le message" */
    "aria-label": string
}

type ButtonProps = TextButtonProps | IconButtonProps

/**
 * The 3 "Type" values of the Figma button, each with its own size (globals.css):
 * text only (.button), icon + text (.button-with-icon), icon only (.button-icon-only)
 */
function layoutClass(hasIcon: boolean, hasText: boolean) {
    if (hasIcon && hasText) return "button-with-icon"
    if (hasIcon) return "button-icon-only"
    return ""
}

/** Class of each variant (globals.css). "disabled" has none: .button:disabled does it */
const VARIANT_CLASSES = {
    enable: "",
    disabled: "",
    secondary: "button-secondary",
}

export default function Button({
    children,
    icon,
    iconColor = "current",
    variant = "enable",
    type = "button",
    href,
    onClick,
    className = "",
    "aria-label": ariaLabel,
}: ButtonProps) {
    const classes = `button ${VARIANT_CLASSES[variant]} ${layoutClass(icon !== undefined, children !== undefined)} ${className}`
    const content = (
        <>
            {/* 16 px box around the icon, like the icon frame in Figma */}
            {icon && (
                <span className="button-icon">
                    <Icon name={icon} color={iconColor} />
                </span>
            )}
            {children}
        </>
    )

    // Link: opens another page (works without JavaScript, can be opened in a new tab)
    if (href) {
        return (
            <Link href={href} aria-label={ariaLabel} className={classes}>
                {content}
            </Link>
        )
    }

    return (
        <button type={type} onClick={onClick} disabled={variant === "disabled"} aria-label={ariaLabel} className={classes}>
            {content}
        </button>
    )
}