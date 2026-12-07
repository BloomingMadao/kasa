import preview from "@/.storybook/preview"
import Tag from "@/app/components/Tag/Tag"
import Collapse from "./Collapse"

// Block that opens / closes with its title ("Équipements", "Catégorie" of a property).
const meta = preview.meta({
    title: "Design system/Collapse",
    component: Collapse,
    args: {
        title: "Équipements",
        children: (
            <ul className="mt-4 flex flex-wrap gap-2">
                {["Micro-Ondes", "Douche italienne", "Frigo", "WIFI"].map((equipment) => (
                    <li key={equipment}>
                        <Tag>{equipment}</Tag>
                    </li>
                ))}
            </ul>
        ),
    },
    decorators: [
        (Story) => (
            <div className="w-[360px]">
                <Story />
            </div>
        ),
    ],
})

/** Open (default) */
export const Open = meta.story({ name: "Ouvert" })

/** Closed: a click on the title opens it */
export const Closed = meta.story({ name: "Fermé", args: { defaultOpen: false } })
