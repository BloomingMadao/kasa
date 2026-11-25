import type { ReactNode } from "react"
import Icon, { type IconColor, type IconName } from "@/app/components/Icon/Icon"

type BaseProps = {
    // Icon of /public/Icons shown before the text (10 px gap from the mockup, see .button)
    icon?: IconName
    // Icon color: "current" = same color as the button's text (white)
    iconColor?: IconColor
    // "disabled": the button can't be clicked (native disabled attribute)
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
            className={`button ${className}`}
        >
            {icon && <Icon name={icon} color={iconColor} />}
            {children}
        </button>
    )
}
