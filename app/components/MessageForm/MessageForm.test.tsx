import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import MessageForm from "./MessageForm"

// Unit tests of the field to write a message (bottom of the conversation)

function renderForm() {
    const onSend = vi.fn()
    render(<MessageForm onSend={onSend} />)
    return { onSend, field: screen.getByRole("textbox", { name: "Votre message" }) }
}

describe("MessageForm (envoyer un message)", () => {
    it("Entrée envoie le message (sans les espaces autour) et vide le champ", async () => {
        const user = userEvent.setup()
        const { onSend, field } = renderForm()

        await user.type(field, "  Bonjour Nathalie  {Enter}")

        expect(onSend).toHaveBeenCalledOnce()
        expect(onSend).toHaveBeenCalledWith("Bonjour Nathalie")
        expect(field).toHaveValue("")
    })

    it("le bouton « Envoyer le message » envoie aussi", async () => {
        const user = userEvent.setup()
        const { onSend, field } = renderForm()

        await user.type(field, "Merci")
        await user.click(screen.getByRole("button", { name: "Envoyer le message" }))

        expect(onSend).toHaveBeenCalledWith("Merci")
    })

    it("Maj + Entrée va à la ligne sans envoyer", async () => {
        const user = userEvent.setup()
        const { onSend, field } = renderForm()

        await user.type(field, "Bonjour,{Shift>}{Enter}{/Shift}À bientôt")

        expect(onSend).not.toHaveBeenCalled()
        expect(field).toHaveValue("Bonjour,\nÀ bientôt")
    })

    it("un message vide ou fait d'espaces n'est pas envoyé", async () => {
        const user = userEvent.setup()
        const { onSend, field } = renderForm()

        await user.type(field, "{Enter}")
        await user.type(field, "   {Enter}")
        await user.click(screen.getByRole("button", { name: "Envoyer le message" }))

        expect(onSend).not.toHaveBeenCalled()
    })
})
