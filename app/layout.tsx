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

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable}`}
    >
      <body className="min-h-full flex flex-col">
        <Header />
          {children}
        <Footer/>
      </body>

    </html>
  );
}
