import preview from "@/.storybook/preview"
import Icon, { type IconName } from "./Icon"

// Icons of /public/Icons (SVG drawn inline, painted with the color of the theme).
const meta = preview.meta({
    title: "Design system/Icon",
    component: Icon,
    argTypes: {
        name: {
            control: "select",
            options: ["back", "chevron", "close", "delete", "fav", "localisation", "menu", "message", "plus", "send", "star"],
        },
        color: {
            control: "select",
            options: ["current", "red-main", "orange-dark", "orange-light", "grey-light", "grey-dark", "black"],
        },
    },
})

/** One icon: choose its name and its color in the Controls panel */
export const Default = meta.story({
    name: "Icône",
    args: { name: "message", color: "red-main" },
})

const NAMES: IconName[] = ["back", "chevron", "close", "delete", "fav", "localisation", "menu", "message", "plus", "send", "star"]

/** All the icons, with their name */
export const AllIcons = meta.story({
    name: "Toutes les icônes",
    args: { name: "message", color: "black" },
    render: (args) => (
        <ul className="grid grid-cols-4 gap-6">
            {NAMES.map((name) => (
                <li key={name} className="flex flex-col items-center gap-2 text-[12px] text-grey-dark">
                    <Icon name={name} color={args.color} />
                    {name}
                </li>
            ))}
        </ul>
    ),
})
