import type { ReactNode } from "react"
import Icon, { type IconColor, type IconName } from "@/app/components/Icon/Icon"

type BaseProps = {
    // Icon of /public/Icons, shown before the text (or alone)
    icon?: IconName
    // Icon color: "current" = same color as the button's text (white).
    // When the button is disabled, the icon is black like in the mockup (see .button:disabled)
    iconColor?: IconColor
    // "disabled": grey button that can't be clicked (native disabled attribute)
    variant?: "enable" | "disabled"
    // HTML type: "button" by default, "submit" to send a form
    type?: "button" | "submit" | "reset"
    onClick?: () => void
    className?: string
}

// Text button, with or without an icon...
type TextButtonProps = BaseProps & {
    children: ReactNode
    "aria-label"?: string
}

// ...or icon-only button: aria-label is required (screen readers have no text to read)
type IconButtonProps = BaseProps & {
    children?: undefined
    icon: IconName
    "aria-label": string
}

type ButtonProps = TextButtonProps | IconButtonProps

// The 3 "Type" values of the Figma button, each with its own size (globals.css):
// text only (.button), icon + text (.button-with-icon), icon only (.button-icon-only)
function layoutClass(hasIcon: boolean, hasText: boolean) {
    if (hasIcon && hasText) return "button-with-icon"
    if (hasIcon) return "button-icon-only"
    return ""
}

export default function Button({
    children,
    icon,
    iconColor = "current",
    variant = "enable",
    type = "button",
    onClick,
    className = "",
    "aria-label": ariaLabel,
}: ButtonProps) {
    return (
        <button
            type={type}
            onClick={onClick}
            disabled={variant === "disabled"}
            aria-label={ariaLabel}
            className={`button ${layoutClass(icon !== undefined, children !== undefined)} ${className}`}
        >
            {/* 16 px box around the icon, like the icon frame in Figma */}
            {icon && (
                <span className="button-icon">
                    <Icon name={icon} color={iconColor} />
                </span>
            )}
            {children}
        </button>
    )
}