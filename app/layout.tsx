import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})


export const metadata: Metadata = {
  title: {
    default : "Kasa | Plateforme de réservation",
    template:"Kasa | %s",
  },
  description: "Plateforme de réservation",
};

/**
 * Root layout: shared by EVERY page (html, body, font, global CSS).
 * No Header/Footer here: a nested layout can add things around a page, but it can never
 * remove what a parent layout shows. So Header/Footer are in (protected)/layout.tsx,
 * and the (auth) pages (login, signin) don't have them.
 * body: at least the height of the screen (min-h-dvh), in a column (flex-col).
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable}`}
    >
      <body className="flex min-h-dvh flex-col">
        {children}
      </body>

    </html>
  );
}