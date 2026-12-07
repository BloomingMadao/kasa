import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ComponentProps } from "react"
import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { Conversation } from "@/app/lib/messages"
import Messaging, { SENT_ALERT_DURATION } from "./Messaging"

// Unit tests of the messaging page (backlog: "Messagerie").
// The conversations are saved in localStorage (one list per account): vitest.setup.ts
// empties it after each test. renderMessaging is in mock mode (demo: true), so a test starts
// with the demo conversations; the tests "vrai backend" use demo: false (no conversation).

const ME = { id: 12, name: "Alice Martin", picture: null }
// A host with no conversation yet (the one of a property opened with "Contacter l'hôte")
const SOPHIE = { id: 13, name: "Sophie Durand", picture: null }
const KEY = "kasa-messages-12"

// jsdom has no window.matchMedia: Messaging uses it to know if the screen is a computer
// (lg: 1024 px and more), where the open conversation is shown next to the list
function setScreen(desktop: boolean) {
    Object.defineProperty(window, "matchMedia", {
        configurable: true,
        writable: true,
        value: (query: string) => ({ matches: desktop, media: query }),
    })
}

function renderMessaging(props: Partial<ComponentProps<typeof Messaging>> = {}) {
    return render(<Messaging me={ME} selectedId={null} newContact={null} propertyId={null} demo {...props} />)
}

/** The links of the list of conversations, the first one at the top */
function conversationLinks() {
    return within(screen.getByRole("list", { name: "Conversations" })).getAllByRole("link")
}

/** The link of the conversation with `name` */
function conversationLink(name: string) {
    return conversationLinks().find((link) => link.textContent?.includes(name))!
}

/** The open conversation (section "Conversation avec …") */
function openConversation() {
    return screen.getByRole("region", { name: /^Conversation/ })
}

/** The conversations saved in localStorage (null: nothing saved yet) */
function saved(key = KEY): Conversation[] | null {
    const raw = localStorage.getItem(key)
    return raw === null ? null : JSON.parse(raw)
}

beforeEach(() => setScreen(true))
afterEach(() => vi.useRealTimers())

describe("Messaging (page Messagerie)", () => {
    it("premier passage : les 5 conversations de démo, la plus récente en haut et ouverte (ordinateur)", () => {
        renderMessaging()

        expect(conversationLinks()).toHaveLength(5)
        expect(conversationLinks()[0]).toHaveTextContent("Nathalie Jean")
        expect(conversationLink("Nathalie Jean")).toHaveAttribute("aria-current", "true")
        expect(conversationLink("Nathalie Jean")).toHaveAttribute("href", "/messaging?c=host-1")
        expect(openConversation()).toHaveAccessibleName("Conversation avec Nathalie Jean")
        expect(within(openConversation()).getByText(/Je vous enverrai le code de la boîte à clés/)).toBeInTheDocument()
    })

    it("la conversation ouverte est marquée comme lue et enregistrée, les autres restent non lues", () => {
        renderMessaging()

        expect(within(conversationLink("Nathalie Jean")).queryByText("Non lu")).not.toBeInTheDocument()
        expect(within(conversationLink("Della Case")).getByText("Non lu")).toBeInTheDocument()
        expect(saved()?.find((conversation) => conversation.id === "host-1")?.readAt).not.toBeNull()
    })

    it("mobile sans conversation choisie : la liste seule, rien n'est marqué comme lu", () => {
        setScreen(false)
        renderMessaging()

        expect(within(conversationLink("Nathalie Jean")).getByText("Non lu")).toBeInTheDocument()
        expect(saved()).toBeNull()
        // Only the h1 of the list ("Messages")
        expect(screen.getAllByRole("heading", { level: 1 }).map((heading) => heading.textContent)).toEqual(["Messages"])
    })

    it("?c=host-3 ouvre la conversation de Franck Maher (mobile : h1 pour les lecteurs d'écran, lien Retour)", () => {
        setScreen(false)
        renderMessaging({ selectedId: "host-3" })

        expect(openConversation()).toHaveAccessibleName("Conversation avec Franck Maher")
        expect(conversationLink("Franck Maher")).toHaveAttribute("aria-current", "true")
        expect(screen.getAllByRole("heading", { level: 1 }).map((heading) => heading.textContent)).toContain(
            "Conversation avec Franck Maher"
        )
        expect(within(openConversation()).getByRole("link", { name: "Retour" })).toHaveAttribute("href", "/messaging")
    })

    it("envoie un message : affiché, enregistré, et sa conversation remonte en haut de la liste", async () => {
        const user = userEvent.setup()
        renderMessaging({ selectedId: "host-7" })

        await user.type(within(openConversation()).getByRole("textbox", { name: "Votre message" }), "Bonjour Adrien{Enter}")

        expect(within(openConversation()).getByText("Bonjour Adrien")).toBeInTheDocument()
        expect(conversationLinks()[0]).toHaveTextContent("Adrien Chiran")
        expect(conversationLinks()[0]).toHaveTextContent("Bonjour Adrien")
        const adrien = saved()?.find((conversation) => conversation.id === "host-7")
        expect(adrien?.messages.at(-1)).toMatchObject({ fromMe: true, text: "Bonjour Adrien" })
    })

    it("après l'envoi : « Message envoyé » en vert (role status), fermé par sa croix", async () => {
        const user = userEvent.setup()
        renderMessaging({ selectedId: "host-7" })
        expect(screen.queryByText("Message envoyé")).not.toBeInTheDocument()

        await user.type(within(openConversation()).getByRole("textbox", { name: "Votre message" }), "Bonjour{Enter}")

        const alert = within(openConversation()).getByRole("status")
        expect(alert).toHaveTextContent("Message envoyé")
        expect(alert).toHaveClass("alert-success")
        await user.click(within(alert).getByRole("button", { name: "Fermer l'alerte" }))
        expect(screen.queryByText("Message envoyé")).not.toBeInTheDocument()
    })

    it("« Message envoyé » disparaît tout seul après 5 secondes", async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true })
        const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
        renderMessaging({ selectedId: "host-7" })

        await user.type(within(openConversation()).getByRole("textbox", { name: "Votre message" }), "Bonjour{Enter}")
        expect(screen.getByText("Message envoyé")).toBeInTheDocument()

        act(() => vi.advanceTimersByTime(SENT_ALERT_DURATION))
        expect(screen.queryByText("Message envoyé")).not.toBeInTheDocument()
    })

    it("« Contacter l'hôte » : l'hôte ajouté en haut de la liste, aucune conversation ouverte", () => {
        renderMessaging({ newContact: SOPHIE, propertyId: "c67ab8a7" })

        expect(conversationLinks()).toHaveLength(6)
        expect(conversationLinks()[0]).toHaveTextContent("Sophie Durand")
        expect(conversationLinks()[0]).toHaveTextContent("Nouvelle conversation")
        // ?property= kept: the new conversation (not saved yet) stays in the list once open
        expect(conversationLinks()[0]).toHaveAttribute("href", "/messaging?property=c67ab8a7&c=host-13")
        expect(conversationLinks()[1]).toHaveAttribute("href", "/messaging?property=c67ab8a7&c=host-1")
        // No conversation open (not even the most recent one): the user chooses
        expect(openConversation()).toHaveAccessibleName("Conversation")
        expect(within(openConversation()).getByText("Veuillez sélectionner une conversation")).toBeInTheDocument()
        expect(screen.queryByRole("textbox", { name: "Votre message" })).not.toBeInTheDocument()
        expect(conversationLinks().some((link) => link.getAttribute("aria-current") === "true")).toBe(false)
        // Nothing saved, nothing marked as read
        expect(saved()).toBeNull()
    })

    it("« Contacter l'hôte » d'un hôte déjà dans la liste : pas de doublon", () => {
        renderMessaging({ newContact: { id: 1, name: "Nathalie Jean", picture: null }, propertyId: "c67ab8a7" })

        expect(conversationLinks()).toHaveLength(5)
        expect(within(openConversation()).getByText("Veuillez sélectionner une conversation")).toBeInTheDocument()
    })

    it("« Envoyer un message » : la conversation avec l'hôte ouverte, enregistrée au 1er message", async () => {
        const user = userEvent.setup()
        setScreen(false)
        renderMessaging({ newContact: SOPHIE, propertyId: "c67ab8a7", selectedId: "host-13" })

        // At the top of the list, open, but not saved while it has no message
        expect(conversationLinks()).toHaveLength(6)
        expect(conversationLinks()[0]).toHaveAttribute("aria-current", "true")
        expect(openConversation()).toHaveAccessibleName("Conversation avec Sophie Durand")
        expect(within(openConversation()).getByText("Écrivez votre premier message à Sophie Durand.")).toBeInTheDocument()
        // Mobile: back to the list, with the host still in it
        expect(within(openConversation()).getByRole("link", { name: "Retour" })).toHaveAttribute("href", "/messaging?property=c67ab8a7")
        expect(saved()).toBeNull()

        await user.type(within(openConversation()).getByRole("textbox", { name: "Votre message" }), "Bonjour{Enter}")

        const sophie = saved()?.find((conversation) => conversation.id === "host-13")
        expect(sophie?.contact).toEqual(SOPHIE)
        expect(sophie?.messages.map((message) => message.text)).toEqual(["Bonjour"])
        expect(within(openConversation()).queryByText(/Écrivez votre premier message/)).not.toBeInTheDocument()
        expect(conversationLinks()).toHaveLength(6)
    })

    it("2 messages de jours différents : la date entre les deux (maquette)", () => {
        const conversation: Conversation = {
            id: "host-3",
            contact: { id: 3, name: "Franck Maher", picture: null },
            messages: [
                { id: "1", fromMe: true, text: "Bonjour", sentAt: new Date(2025, 8, 2, 18, 0).toISOString() },
                { id: "2", fromMe: false, text: "Bonsoir", sentAt: new Date(2025, 8, 3, 9, 30).toISOString() },
            ],
            readAt: new Date(2025, 8, 3, 10, 0).toISOString(),
        }
        localStorage.setItem(KEY, JSON.stringify([conversation]))

        renderMessaging()

        // Only one separator (the 1st message has none), with the day of the 2nd message
        const [separator, ...others] = within(openConversation()).getAllByText(/Septembre 2025/)
        expect(others).toHaveLength(0)
        expect(separator).toHaveTextContent("03 Septembre 2025")
        expect(separator).toHaveAttribute("datetime", conversation.messages[1].sentAt)
    })

    it("chaque compte a ses propres conversations", () => {
        localStorage.setItem("kasa-messages-13", "[]")

        const { unmount } = renderMessaging()
        expect(conversationLinks()).toHaveLength(5)
        unmount()

        renderMessaging({ me: { ...ME, id: 13 } })
        expect(screen.getByText("Aucune conversation pour le moment.")).toBeInTheDocument()
    })

    it("vrai backend, nouveau compte : aucune conversation (pas de démo), et comment en commencer une", () => {
        renderMessaging({ demo: false })

        expect(screen.queryByRole("list", { name: "Conversations" })).not.toBeInTheDocument()
        expect(screen.getByText("Aucune conversation pour le moment.")).toBeInTheDocument()
        // textContent: getByText would turn the non-breaking spaces into plain spaces
        expect(screen.getByText(/^Pour écrire à un hôte/).textContent).toBe(
            "Pour écrire à un hôte, ouvrez la page d’un logement et cliquez sur «\u00a0Contacter l’hôte\u00a0»."
        )
        // Desktop: nothing open, and no "Veuillez sélectionner" (there is nothing to choose)
        expect(openConversation()).toHaveAccessibleName("Conversation")
        expect(screen.queryByText("Veuillez sélectionner une conversation")).not.toBeInTheDocument()
        expect(saved()).toBeNull()
    })

    it("vrai backend, « Contacter l'hôte » : l'hôte seul dans la liste, enregistré à son 1er message", async () => {
        const user = userEvent.setup()
        const { unmount } = renderMessaging({ demo: false, newContact: SOPHIE, propertyId: "c67ab8a7" })

        expect(conversationLinks()).toHaveLength(1)
        expect(conversationLinks()[0]).toHaveTextContent("Sophie Durand")
        expect(within(openConversation()).getByText("Veuillez sélectionner une conversation")).toBeInTheDocument()
        unmount()

        // "Envoyer un message": the conversation open, saved alone (no demo conversation with it)
        renderMessaging({ demo: false, newContact: SOPHIE, propertyId: "c67ab8a7", selectedId: "host-13" })
        await user.type(within(openConversation()).getByRole("textbox", { name: "Votre message" }), "Bonjour{Enter}")

        expect(saved()?.map((conversation) => conversation.id)).toEqual(["host-13"])
    })

    it("données illisibles dans le localStorage : une liste vide, sans planter", () => {
        localStorage.setItem(KEY, "{pas du JSON")

        renderMessaging()

        expect(screen.getByText("Aucune conversation pour le moment.")).toBeInTheDocument()
        expect(screen.queryByRole("list", { name: "Conversations" })).not.toBeInTheDocument()
    })
})
