"use client"
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore, type ReactNode } from "react"

// ============================================================================
//  FAVORITES (backlog "Ajouter aux favoris": local storage with Context and localStorage)
//  - localStorage: the list of favorite ids stays in the browser (after a reload,
//    or when the tab is closed and opened again), one list per account
//  - Context: every heart and the "Vos favoris" page read the same list,
//    so a click on a heart updates them all at once
// ============================================================================

type FavoritesContextValue = {
    /** Ids of the favorite properties, in the order they were added */
    favoriteIds: string[]
    /**
     * false while the list isn't read yet: on the server (no localStorage there)
     * and during the hydration of the page in the browser
     */
    ready: boolean
    isFavorite: (propertyId: string) => boolean
    /** Adds the property to the favorites, or removes it if it is already there */
    toggleFavorite: (propertyId: string) => void
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null)

// ----------------------------------------------------------------------------
//  localStorage
// ----------------------------------------------------------------------------

/**
 * Key of the list in localStorage: one list per account ("kasa-favorites-<key of the account>",
 * see accountStorageId in app/lib/api.ts), so 2 accounts on the same browser don't share their favorites
 */
function storageKey(userId: number | string | null) {
    return userId === null ? "kasa-favorites" : `kasa-favorites-${userId}`
}

/** Functions to call when the list changes (given by useSyncExternalStore) */
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
    listeners.add(listener)
    // "storage": the list was changed in another tab of the same browser
    window.addEventListener("storage", listener)
    return () => {
        listeners.delete(listener)
        window.removeEventListener("storage", listener)
    }
}

/**
 * Text saved in localStorage, e.g. '["c67ab8a7","b9123946"]'.
 * "[]" when there is nothing yet, or when localStorage is blocked (some private modes)
 */
function readRaw(key: string): string {
    try {
        return localStorage.getItem(key) ?? "[]"
    } catch {
        return "[]"
    }
}

/** Text → list of ids. An empty list if the text isn't valid (e.g. edited by hand in the DevTools) */
function parseIds(raw: string | null): string[] {
    if (!raw) return []
    try {
        const value: unknown = JSON.parse(raw)
        return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : []
    } catch {
        return []
    }
}

function writeIds(key: string, ids: string[]) {
    try {
        localStorage.setItem(key, JSON.stringify(ids))
    } catch {
        // localStorage full or blocked: the change can't be saved
    }
    // Warns the components of this tab (the "storage" event only reaches the OTHER tabs)
    listeners.forEach((listener) => listener())
}

// ----------------------------------------------------------------------------
//  Provider and hook
// ----------------------------------------------------------------------------

type FavoritesProviderProps = {
    /**
     * Key of the logged-in account in localStorage (null: not logged in).
     * The pages give accountStorageId(user) (app/lib/api.ts): a hash of the email, not the id,
     * which the backend on Render can give again to a new account after a reset of its database
     */
    userId: number | string | null
    /** The components that can read and change the favorites */
    children: ReactNode
}

/** Gives the favorites to all the components inside it (see app/(protected)/layout.tsx) */
export function FavoritesProvider({ userId, children }: FavoritesProviderProps) {
    const key = storageKey(userId)

    // useSyncExternalStore: the React way to read data stored outside React (here localStorage).
    // It re-renders the components when subscribe warns that the list changed.
    // 3rd function: value used on the server and during hydration: null = "not read yet"
    const raw = useSyncExternalStore(subscribe, () => readRaw(key), () => null)
    const favoriteIds = useMemo(() => parseIds(raw), [raw])

    const toggleFavorite = useCallback(
        (propertyId: string) => {
            // Read again from localStorage: another tab may have changed the list
            const ids = parseIds(readRaw(key))
            writeIds(key, ids.includes(propertyId) ? ids.filter((id) => id !== propertyId) : [...ids, propertyId])
        },
        [key]
    )

    // useMemo: the same object as long as nothing changes (the components using it don't re-render for nothing)
    const value = useMemo<FavoritesContextValue>(
        () => ({
            favoriteIds,
            ready: raw !== null,
            isFavorite: (propertyId) => favoriteIds.includes(propertyId),
            toggleFavorite,
        }),
        [favoriteIds, raw, toggleFavorite]
    )

    // React 19: the context itself is the provider (no more <FavoritesContext.Provider>)
    return <FavoritesContext value={value}>{children}</FavoritesContext>
}

/**
 * To read the favorites in a component: const { isFavorite, toggleFavorite } = useFavorites()
 *
 * @returns favoriteIds, ready, isFavorite and toggleFavorite
 * @throws when it is used outside `<FavoritesProvider>`
 */
export function useFavorites() {
    const context = useContext(FavoritesContext)
    if (!context) {
        throw new Error("useFavorites() must be used inside <FavoritesProvider>")
    }
    return context
}
