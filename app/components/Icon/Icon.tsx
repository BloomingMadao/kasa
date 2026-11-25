import type { StaticImageData } from "next/image"
import IconBack from "@/public/Icons/Icon-back.svg"
import IconClose from "@/public/Icons/Icon-close.svg"
import IconDelete from "@/public/Icons/Icon-delete.svg"
import IconFav from "@/public/Icons/Icon-fav.svg"
import IconLocalisation from "@/public/Icons/Icon-localisation.svg"
import IconMenu from "@/public/Icons/Icon-menu.svg"
import IconMessage from "@/public/Icons/Icon-message.svg"
import IconPlus from "@/public/Icons/Icon-plus.svg"
import IconSend from "@/public/Icons/Icon-send.svg"

// All the icons of /public/Icons (exported from Figma).
// To add one: put the .svg in /public/Icons, import it above and add it here.
const ICONS = {
    back: IconBack,
    close: IconClose,
    delete: IconDelete,
    fav: IconFav,
    localisation: IconLocalisation,
    menu: IconMenu,
    message: IconMessage,
    plus: IconPlus,
    send: IconSend,
}

// Colors of the @theme in globals.css (keep this list in sync with it).
// Full class names (not `bg-${color}`): Tailwind only generates the classes
// it finds written in full in the code.
// "current": the color of the surrounding text, e.g. a link (follows its hover color).
// These are text colors: the icon is painted with currentColor (see below), so the
// "bold" halo on hover (.icon in globals.css) always has the icon's own color.
const COLORS = {
    current: "",
    "red-main": "text-red-main",
    "orange-dark": "text-orange-dark",
    "orange-light": "text-orange-light",
    "grey-light": "text-grey-light",
    "grey-dark": "text-grey-dark",
    black: "text-black",
}

export type IconName = keyof typeof ICONS
export type IconColor = keyof typeof COLORS

type IconProps = {
    name: IconName
    color: IconColor
    // Optional: another size than the SVG's own size
    width?: number
    height?: number
}

// Displays an icon of /public/Icons in one of the theme colors.
// The SVGs have their color hard-coded (#0D0D0D): with <Image>, they can't be recolored.
// Here the file is used as a mask (its shape) and the color comes from a CSS class.
// Decorative (aria-hidden): an icon-only link gets its name from a .sr-only text next to it.
// Two spans: the outer one (.icon) carries the color and the hover "bold" filter
// (a filter on the masked span itself would be cut off by its own mask).
export default function Icon({ name, color, width, height }: IconProps){
    const icon: StaticImageData = ICONS[name]
    return(
        <span aria-hidden="true" className={`icon inline-flex shrink-0 ${COLORS[color]}`}>
            <span
                className="inline-block bg-current"
                style={{
                    width: width ?? icon.width,
                    height: height ?? icon.height,
                    maskImage: `url(${icon.src})`,
                    maskSize: "contain",
                    maskRepeat: "no-repeat",
                    maskPosition: "center",
                }}
            />
        </span>
    )
}
