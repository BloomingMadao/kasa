import preview from "@/.storybook/preview"
import Header from "./Header"

// Header of the pages (desktop: 1024 px and more). Below, MobileNav takes its place.
const meta = preview.meta({
    title: "Mise en page/Header",
    component: Header,
    parameters: { layout: "fullscreen", nextjs: { navigation: { pathname: "/homepage" } } },
    globals: { viewport: { value: "kasaDesktop" } },
})

/** Logged in: menu, favorites, messaging, "Se déconnecter" (Server Action, replaced in Storybook) */
export const LoggedIn = meta.story({
    name: "Connecté",
    args: { loggedIn: true },
})

/** Visitor (page "À propos"): "Se connecter" instead of the account links */
export const LoggedOut = meta.story({
    name: "Visiteur",
    args: { loggedIn: false },
    parameters: { nextjs: { navigation: { pathname: "/about" } } },
})
