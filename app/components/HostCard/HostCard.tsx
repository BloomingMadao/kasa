import Image from "next/image"
import Button from "@/app/components/Button/Button"
import Icon from "@/app/components/Icon/Icon"
import { conversationId } from "@/app/lib/messages"
import type { PropertyHost } from "@/app/lib/types"

type HostCardProps = {
    /** Id of the property: the buttons open the conversation with its host */
    propertyId: string
    /** The host: name and photo (none: "Hôte inconnu") */
    host?: PropertyHost
    /** Average rating of the property (0 = no rating: the badge is hidden) */
    rating?: number
    /**
     * true when the logged-in user is the host of this property (e.g. a property they added):
     * no contact buttons, nobody writes to themselves
     */
    isHost?: boolean
    /** Extra classes on the card */
    className?: string
}

/**
 * "Votre hôte" card of the property page: photo, name, rating and the 2 contact buttons
 * (a short text instead when the logged-in user is the host).
 * Mockup: white, 1 px grey-light border, 10 px corners, content 24 px from the edges
 * (1 px border + 23 px: in Figma the border is drawn inside the card).
 * 22 px on top: the title's text is 28 px under the top edge, like in Figma.
 */
export default function HostCard({ propertyId, host, rating = 0, isHost = false, className = "" }: HostCardProps) {
    return (
        <section className={`rounded-[10px] border border-grey-light bg-white px-[23px] pt-[22px] pb-6 ${className}`}>
            <h2 className="text-[16px] leading-6 font-medium">Votre hôte</h2>

            {/* Mockup: 24 px under the title, photo / name / rating 18 px apart, centered vertically */}
            <div className="mt-6 flex items-center gap-[18px]">
                {/* Photo: 81 px square, 10 px corners. alt="": the name is written next to it */}
                <div className="relative size-[81px] shrink-0 overflow-hidden rounded-[10px] bg-grey-light">
                    {host?.picture && (
                        <Image src={host.picture} alt="" fill sizes="81px" className="object-cover" />
                    )}
                </div>
                <p className="text-[16px] leading-6">{host?.name ?? "Hôte inconnu"}</p>

                {/* Rating: grey-light badge, 10 px corners, red-main star + number (Inter 16 px).
                    toLocaleString: "4,5" with a comma, at most 1 decimal */}
                {rating > 0 && (
                    <p className="flex shrink-0 items-center gap-1.5 rounded-[10px] bg-grey-light px-2.5 py-2.5 text-[16px] leading-[19px]">
                        <Icon name="star" color="red-main" />
                        <span className="sr-only">Note :</span>
                        {rating.toLocaleString("fr-FR", { maximumFractionDigits: 1 })}
                        <span className="sr-only">sur 5</span>
                    </p>
                )}
            </div>

            {/* 2 full-width buttons, 8 px apart, 24 px under the photo. href: Button renders a link.
                - "Contacter l’hôte": the messaging page, the host added to the list, no conversation
                  open (the user chooses it)
                - "Envoyer un message": the messaging page with the conversation with the host open
                  (created with the 1st message if there is none yet)
                Host without id (unknown): both only open the messaging page.
                The logged-in user is the host (isHost): a short grey text instead of the buttons
                (a conversation with yourself makes no sense) */}
            {isHost ? (
                <p className="mt-6 leading-5 text-grey-dark">Vous êtes l’hôte de ce logement.</p>
            ) : (
                <div className="mt-6 flex flex-col gap-2">
                    <Button href={`/messaging?property=${propertyId}`} className="w-full">
                        Contacter l’hôte
                    </Button>
                    <Button
                        href={`/messaging?property=${propertyId}${host?.id !== undefined ? `&c=${conversationId(host.id)}` : ""}`}
                        className="w-full"
                    >
                        Envoyer un message
                    </Button>
                </div>
            )}
        </section>
    )
}
