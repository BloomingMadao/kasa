import type { Metadata } from "next"
import Footer from "@/app/components/Footer/Footer"
import Header from "@/app/components/Header/Header"
import NotFoundActions from "@/app/components/NotFoundActions/NotFoundActions"
import { getCurrentUser } from "@/app/lib/api"

/**
 * Tab title: "Kasa | Page introuvable" (template of app/layout.tsx).
 * Allowed here because this file is a Server Component (no "use client").
 */
export const metadata: Metadata = { title: "Page introuvable" }

/**
 * 404 page: shown for every URL that doesn't exist, and when a page calls notFound().
 * The buttons need the browser (useRouter, onClick): they are in NotFoundActions,
 * a Client Component. A Server Component can display a Client Component, as long as
 * it doesn't pass it a function.
 * `<main>`: the root layout has none, and each page needs one (main content landmark).
 * Header and Footer, like the mockups of the 404 page (desktop and mobile). This file is shown
 * inside the root layout only (app/layout.tsx), not inside (protected)/layout.tsx: it has to add
 * them itself. The fragment <> adds no element: they stay direct children of `<body>`.
 * async: the Header needs to know if the visitor is logged in (cookie of the session).
 */
export default async function NotFound() {
  const user = await getCurrentUser()

  return (
    <>
      <Header loggedIn={user !== null} />
      <main className="flex flex-1 flex-col items-center justify-center gap-[40px] px-4 py-8">
        <div className="flex flex-col items-center">
          {/* Mockup: Inter Black (900) 100 px, red-main (h1 of globals.css),
              1 px between the digits (measured).
              leading-none: 100 px line box, i.e. 12 px above the digits and 13 px below.
              In the mockup, what is centered is what you see (from the top of the digits
              to the bottom of the buttons): -mt-3 takes the 12 px above the digits out of the centering */}
          <h1 className="-mt-3 text-[100px] leading-none font-black tracking-[1px]">404</h1>
          {/* 20 px under the 404 line box, 2 lines of 20 px.
              <br />: the mockup breaks the line after "pris", on desktop and mobile */}
          <p className="mt-5 text-center leading-5">
            Il semble que la page que vous cherchez ait pris <br /> des vacances… ou n’ait jamais existé.
          </p>
        </div>
        <NotFoundActions />
      </main>
      <Footer />
    </>
  )
}