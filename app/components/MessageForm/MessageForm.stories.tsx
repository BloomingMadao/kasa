import preview from "@/.storybook/preview"
import { fn } from "storybook/test"
import MessageForm from "./MessageForm"

// Field to write a message (Enter sends, Shift + Enter goes to the next line).
const meta = preview.meta({
    title: "Messagerie/MessageForm",
    component: MessageForm,
    args: { onSend: fn() },
    decorators: [
        (Story) => (
            <div className="w-[684px] max-w-full">
                <Story />
            </div>
        ),
    ],
})

/** Write a message, then Enter: onSend is called (Actions panel) */
export const Default = meta.story({})
