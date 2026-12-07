import preview from "@/.storybook/preview"
import { expect, userEvent, within } from "storybook/test"
import MobileNav from "./MobileNav"

// Header of the pages on mobile (under 1024 px): logo + menu button, full-screen menu (<dialog>).
const meta = preview.meta({
    title: "Mise en page/MobileNav",
    component: MobileNav,
    parameters: { layout: "fullscreen", nextjs: { navigation: { pathname: "/homepage" } } },
    globals: { viewport: { value: "kasaMobile" } },
    args: { loggedIn: true },
})

/** Opens the menu like a user (play function: runs after the story is displayed) */
async function openMenu({ canvasElement }: { canvasElement: HTMLElement }) {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole("button", { name: "Ouvrir le menu" }))
    await expect(canvas.getByRole("dialog", { name: "Menu" })).toBeVisible()
}

/** Closed */
export const Closed = meta.story({ name: "Fermé" })

/** Open: the menu takes the whole screen (Escape or the cross closes it) */
export const Open = meta.story({ name: "Ouvert", play: openMenu })

/** Visitor: "Se connecter" in the menu */
export const LoggedOut = meta.story({
    name: "Ouvert (visiteur)",
    args: { loggedIn: false },
    play: openMenu,
})
