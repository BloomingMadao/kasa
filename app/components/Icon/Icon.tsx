import type { ComponentType, SVGProps } from "react"
// With SVGR (next.config.ts), each .svg of /public/Icons is imported as a React component
import IconBack from "@/public/Icons/Icon-back.svg"
import IconChevron from "@/public/Icons/Icon-chevron.svg"
import IconClose from "@/public/Icons/Icon-close.svg"
import IconDelete from "@/public/Icons/Icon-delete.svg"
import IconFav from "@/public/Icons/Icon-fav.svg"
import IconLocalisation from "@/public/Icons/Icon-localisation.svg"
import IconMenu from "@/public/Icons/Icon-menu.svg"
import IconMessage from "@/public/Icons/Icon-message.svg"
import IconPlus from "@/public/Icons/Icon-plus.svg"
import IconSend from "@/public/Icons/Icon-send.svg"
import IconStar from "@/public/Icons/Icon-star.svg"

/**
 * All the icons of /public/Icons (exported from Figma).
 * To add one: put the .svg in /public/Icons, import it above and add it here.
 */
const ICONS = {
    back: IconBack,
    chevron: IconChevron,
    close: IconClose,
    delete: IconDelete,
    fav: IconFav,
    localisation: IconLocalisation,
    menu: IconMenu,
    message: IconMessage,
    plus: IconPlus,
    send: IconSend,
    star: IconStar,
}

/**
 * Colors of the @theme in globals.css (keep this list in sync with it).
 * Full class names (not `text-${color}`): Tailwind only generates the classes
 * it finds written in full in the code.
 * "current": the color of the surrounding text, e.g. a link (follows its hover color).
 */
const COLORS = {
    current: "",
    "red-main": "text-red-main",
    "orange-dark": "text-orange-dark",
    "orange-light": "text-orange-light",
    "grey-light": "text-grey-light",
    "grey-dark": "text-grey-dark",
    black: "text-black",
}

/** Name of an icon: "back", "message", "plus"… */
export type IconName = keyof typeof ICONS
/** Color of an icon: a color of the theme, or "current" (color of the text around it) */
export type IconColor = keyof typeof COLORS

type IconProps = {
    /** Which icon of /public/Icons */
    name: IconName
    /** Color of the theme, or "current": the color of the text around it */
    color: IconColor
    /** Optional: another size than the SVG's own size */
    width?: number
    /** Optional: another height than the SVG's own height */
    height?: number
}

/**
 * Displays an icon of /public/Icons in one of the theme colors.
 * The SVG is drawn inline: .icon in globals.css paints it with currentColor
 * and thickens its line on hover (the colors written in the Figma files are replaced).
 * Decorative (aria-hidden): an icon-only link gets its name from a .sr-only text next to it.
 */
export default function Icon({ name, color, width, height }: IconProps){
    const Svg: ComponentType<SVGProps<SVGSVGElement>> = ICONS[name]
    return (
        <Svg
            aria-hidden="true"
            className={`icon shrink-0 overflow-visible ${COLORS[color]}`}
            {...(width !== undefined && { width })}
            {...(height !== undefined && { height })}
        />
    )
}
