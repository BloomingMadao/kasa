import type { Metadata } from "next"
import AddPropertyForm from "@/app/components/AddPropertyForm/AddPropertyForm"
import Button from "@/app/components/Button/Button"
import { ensureSessionAccount, getCurrentUser } from "@/app/lib/api"

export const metadata: Metadata = {
    title: "Ajouter une propriété"
}

/**
 * "Ajouter une propriété" page (mockups: desktop and mobile).
 * Content 1168 px wide at most (max-w 1200 px - 2 × 16 px), centered.
 * Under the header: 26 px (mobile), 40 px (desktop). Above the footer: 10 px (mobile), 40 px (desktop)
 */
export default async function AddPropertyPage() {
    const user = await getCurrentUser()
    // The account still exists in the backend (the free Render backend empties its database
    // when it sleeps, the cookie stays): otherwise straight to the login page, before the form
    // is filled for nothing. The form action checks it again (see createPropertyAction)
    if (user) await ensureSessionAccount(user)

    return (
        <main className="mx-auto w-full max-w-[1200px] px-4 pt-[26px] pb-2.5 lg:pt-10 lg:pb-10">
            {/* "Retour aux annonces" (mobile) / "Retour" (desktop, " aux annonces" only for screen readers).
                font-medium on the <span>: the links of the site get bold on hover (globals.css),
                the text of a button must not */}
            <Button href="/homepage" icon="back" variant="secondary">
                <span className="font-medium">Retour</span>
                <span className="font-medium lg:sr-only">&nbsp;aux annonces</span>
            </Button>

            <AddPropertyForm account={{ name: user?.name ?? "", picture: user?.picture ?? null }} />
        </main>
    )
}
