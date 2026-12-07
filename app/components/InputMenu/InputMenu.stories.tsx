import preview from "@/.storybook/preview"
import InputMenu from "./InputMenu"

// Link of the menus (Header, MobileNav). The link of the current page is shown as such
// (aria-current="page": red, bold).
const meta = preview.meta({
    title: "Design system/InputMenu",
    component: InputMenu,
    args: { href: "/about", children: "À propos" },
})

/** Link of the desktop menu */
export const Default = meta.story({})

/** On its page (parameters.nextjs.navigation.pathname: the URL of the page) */
export const CurrentPage = meta.story({
    name: "Page en cours",
    parameters: { nextjs: { navigation: { pathname: "/about" } } },
})

/** Red link "+Ajouter un logement" */
export const Secondary = meta.story({
    args: { href: "/property/add", children: "+Ajouter un logement", variant: "secondary" },
})

/** "Se connecter" (visitor) */
export const Logout = meta.story({
    args: { href: "/login", children: "Se connecter", variant: "logout" },
})

/** Big link of the mobile menu */
export const Mobile = meta.story({
    args: { href: "/homepage", children: "Accueil", variant: "mobile" },
    decorators: [
        (Story) => (
            <div className="w-[358px]">
                <Story />
            </div>
        ),
    ],
})
