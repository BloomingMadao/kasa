"use client"
import { useCallback, useSyncExternalStore } from "react"

// ============================================================================
//  useStoredValue: reads and writes a text saved in localStorage, and re-renders
//  the components when it changes (in this tab or in another tab of the browser).
//  Used by the messages (useConversations).
// ============================================================================

/** Functions to call when a saved value changes (given by useSyncExternalStore) */
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
    listeners.add(listener)
    // "storage": a value was changed in another tab of the same browser
    window.addEventListener("storage", listener)
    return () => {
        listeners.delete(listener)
        window.removeEventListener("storage", listener)
    }
}

/** null: nothing saved under this key (or localStorage blocked, in some private modes) */
function read(key: string): string | null {
    try {
        return localStorage.getItem(key)
    } catch {
        return null
    }
}

/**
 * Text saved in localStorage under `key`.
 * Returns [value, setValue]:
 * - value: `undefined` on the server and during the hydration of the page (localStorage
 *   only exists in the browser: "not read yet"), `null` when nothing is saved, otherwise the text
 * - setValue(text): saves the text and re-renders every component that reads this key
 *
 * @param key - key in localStorage, e.g. "kasa-messages-12"
 * @returns [value, setValue]
 */
export function useStoredValue(key: string): [string | null | undefined, (value: string) => void] {
    // useSyncExternalStore: the React way to read data stored outside React.
    // 3rd function: value used on the server and during hydration
    const value = useSyncExternalStore(subscribe, () => read(key), () => undefined)

    const setValue = useCallback(
        (next: string) => {
            try {
                localStorage.setItem(key, next)
            } catch {
                // localStorage full or blocked: the change can't be saved
            }
            // Warns the components of this tab (the "storage" event only reaches the OTHER tabs)
            listeners.forEach((listener) => listener())
        },
        [key]
    )

    return [value, setValue]
}
