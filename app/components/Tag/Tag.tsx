import Icon from "@/app/components/Icon/Icon"

type TagProps = {
    /** Text of the tag, e.g. "Wi-Fi" */
    children: string
    /**
     * With onDelete, the tag shows a "×" button that calls it (e.g. remove an equipment
     * from the add property form). Without it, the tag is only a label.
     */
    onDelete?: () => void
    /** Extra classes on the tag */
    className?: string
}

/**
 * No "use client": without hooks, this component works in Server and Client Components.
 * (onDelete can only be passed from a Client Component.)
 */
export default function Tag({ children, onDelete, className = "" }: TagProps) {
    return (
        <span className={`tag ${className}`}>
            {children}
            {onDelete && (
                // aria-label: the button has no text, screen readers read "Supprimer Wi-Fi"
                <button type="button" onClick={onDelete} aria-label={`Supprimer ${children}`} className="tag-delete">
                    <Icon name="close" color="current" />
                </button>
            )}
        </span>
    )
}