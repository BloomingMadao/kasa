import Header from "@/app/components/Header/Header"
import Footer from "@/app/components/Footer/Footer"

// Layout of the site pages (homepage, about, favorites, messaging, property…):
// Header on top, Footer at the bottom.
// The fragment <> adds no element: Header, page and Footer stay direct children of <body>
// (a flex column, see layout.tsx), so the Footer's mt-auto still keeps it at the bottom.
export default function ProtectedLayout({ children }: LayoutProps<"/">) {
    return (
        <>
            <Header />
            {children}
            <Footer />
        </>
    )
}