import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Header from "./components/Header/Header";
import Footer from "./components/Footer/Footer";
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

// body: at least the height of the screen (min-h-dvh), in a column (flex-col).
// The Footer has mt-auto: on a short page it is pushed to the bottom of the screen,
// on a long page it simply comes after the content.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable}`}
    >
      <body className="flex min-h-dvh flex-col">
        <Header />
          {children}
        <Footer/>
      </body>

    </html>
  );
}