import { describe, expect, it } from "vitest"
import {
    conversationId,
    demoConversations,
    formatDay,
    formatListDate,
    formatTime,
    isSameDay,
    isUnread,
    newMessageId,
    sortConversations,
    type ChatMessage,
    type Conversation,
} from "./messages"

// Unit tests of the helpers of the messaging page (app/lib/messages.ts).
// The dates are built in the time zone of the machine (new Date(year, month, day, h, m)),
// like the browser does: the tests give the same result in Paris, in Tokyo or in UTC.

/** ISO date of a local date (month: 1 = January) */
function iso(year: number, month: number, day: number, hours = 12, minutes = 0) {
    return new Date(year, month - 1, day, hours, minutes).toISOString()
}

/** A message with only what the helpers read */
function message(fromMe: boolean, sentAt: string): ChatMessage {
    return { id: sentAt, fromMe, text: "Bonjour", sentAt }
}

/** A conversation with the host `contactId` */
function conversation(contactId: number, messages: ChatMessage[], readAt: string | null = null): Conversation {
    return {
        id: conversationId(contactId),
        contact: { id: contactId, name: `Hôte ${contactId}`, picture: null },
        messages,
        readAt,
    }
}

describe("conversationId", () => {
    it("une conversation par hôte : host-<id de l'hôte>", () => {
        expect(conversationId(3)).toBe("host-3")
    })
})

describe("isUnread (point rouge « Non lu »)", () => {
    const monday = iso(2026, 11, 30, 10)
    const tuesday = iso(2026, 12, 1, 10)

    it("dernier message de l'hôte, jamais ouverte : non lue", () => {
        expect(isUnread(conversation(1, [message(false, monday)]))).toBe(true)
    })

    it("dernier message de l'hôte arrivé après la dernière ouverture : non lue", () => {
        expect(isUnread(conversation(1, [message(false, tuesday)], monday))).toBe(true)
    })

    it("ouverte après le dernier message de l'hôte : lue", () => {
        expect(isUnread(conversation(1, [message(false, monday)], tuesday))).toBe(false)
    })

    it("dernier message envoyé par l'utilisateur : jamais non lue", () => {
        expect(isUnread(conversation(1, [message(false, monday), message(true, tuesday)]))).toBe(false)
    })

    it("conversation vide (premier contact) : pas non lue", () => {
        expect(isUnread(conversation(1, []))).toBe(false)
    })
})

describe("sortConversations", () => {
    it("la conversation au message le plus récent en premier, les vides à la fin", () => {
        const old = conversation(1, [message(true, iso(2026, 11, 20))])
        const recent = conversation(2, [message(false, iso(2026, 12, 4))])
        const empty = conversation(3, [])
        const middle = conversation(4, [message(true, iso(2026, 11, 28))])
        const list = [old, empty, recent, middle]

        expect(sortConversations(list).map((item) => item.id)).toEqual(["host-2", "host-4", "host-1", "host-3"])
        // A new array: the list given is not changed (React state)
        expect(list.map((item) => item.id)).toEqual(["host-1", "host-3", "host-2", "host-4"])
    })
})

describe("newMessageId", () => {
    it("donne un id différent à chaque message", () => {
        const ids = new Set(Array.from({ length: 100 }, () => newMessageId()))
        expect(ids.size).toBe(100)
    })
})

describe("dates en français", () => {
    const now = new Date(2026, 11, 5, 15, 30) // Saturday 5 December 2026, 15:30

    it("formatTime : heure et minutes sur 2 chiffres", () => {
        expect(formatTime(iso(2026, 12, 5, 9, 4))).toBe("09:04")
        expect(formatTime(iso(2026, 12, 5, 14, 4))).toBe("14:04")
    })

    it("isSameDay : même jour, quelle que soit l'heure", () => {
        expect(isSameDay(new Date(2026, 11, 5, 0, 1), new Date(2026, 11, 5, 23, 59))).toBe(true)
        expect(isSameDay(new Date(2026, 11, 5, 23, 59), new Date(2026, 11, 6, 0, 1))).toBe(false)
    })

    it("formatListDate : l'heure aujourd'hui, « Hier » la veille, sinon jj/mm", () => {
        expect(formatListDate(iso(2026, 12, 5, 14, 4), now)).toBe("14:04")
        expect(formatListDate(iso(2026, 12, 4, 23, 59), now)).toBe("Hier")
        expect(formatListDate(iso(2026, 12, 3, 10), now)).toBe("03/12")
        expect(formatListDate(iso(2026, 11, 28, 10), now)).toBe("28/11")
    })

    it("formatListDate : « Hier » aussi d'un mois et d'une année à l'autre", () => {
        expect(formatListDate(iso(2026, 11, 30, 18), new Date(2026, 11, 1, 8))).toBe("Hier")
        expect(formatListDate(iso(2025, 12, 31, 18), new Date(2026, 0, 1, 8))).toBe("Hier")
    })

    it("formatDay : séparateur de jour avec une majuscule au mois (maquette)", () => {
        expect(formatDay(iso(2025, 9, 3, 10))).toBe("03 Septembre 2025")
        expect(formatDay(iso(2026, 12, 25, 10))).toBe("25 Décembre 2026")
    })
})

describe("demoConversations (premier passage sur la messagerie)", () => {
    const now = new Date(2026, 11, 5, 15, 30)
    const demo = demoConversations(now)

    it("5 conversations, une par hôte", () => {
        expect(demo).toHaveLength(5)
        expect(new Set(demo.map((item) => item.id)).size).toBe(5)
        for (const item of demo) expect(item.id).toBe(conversationId(item.contact.id))
    })

    it("datées à partir d'aujourd'hui : la plus récente est celle de Nathalie Jean, ce matin", () => {
        const [first] = sortConversations(demo)
        expect(first.contact.name).toBe("Nathalie Jean")
        expect(formatListDate(first.messages.at(-1)!.sentAt, now)).toBe("09:41")
    })

    it("les messages de chaque conversation vont du plus ancien au plus récent", () => {
        for (const item of demo) {
            const dates = item.messages.map((entry) => entry.sentAt)
            expect(dates).toEqual([...dates].sort())
        }
    })

    it("2 conversations non lues (Nathalie Jean et Della Case)", () => {
        expect(demo.filter(isUnread).map((item) => item.contact.name)).toEqual(["Nathalie Jean", "Della Case"])
    })
})
