/**
 * ============================================================================
 *  SMALL HELPERS (French texts for the interface)
 * ============================================================================
 *  The backend returns "technical" values (English error messages, ISO dates,
 *  numbers). These helpers turn them into readable French text.
 * ============================================================================
 */

import type { Property, PropertyDetail, Role } from "./types";

// ----------------------------------------------------------------------------
// Error messages
// ----------------------------------------------------------------------------
// The backend answers in English ({ "error": "invalid credentials" }) with an HTTP code.
// api.ts and mock-api.ts give the user a French message instead, chosen with
// the backend's message when it's known, otherwise the HTTP code and the "context"
// (the route that was called).

/** Message when the backend can't be reached (stopped, wrong URL_API...) */
export const NETWORK_ERROR_MESSAGE = "Une erreur est survenue, veuillez réessayer ultérieurement";

/** Messages for some errors of the backend (its exact text, see services/*.js) */
const BACKEND_MESSAGES: Record<string, string> = {
  "name is required": "Le nom est obligatoire",
  "email is required": "L'email est obligatoire",
  "password must be at least 6 characters": "Le mot de passe doit contenir au moins 6 caractères",
  "title is required": "Le titre est obligatoire",
  "host_id or host{name,picture} is required": "L'hôte du logement est obligatoire",
  "user_id is required": "L'auteur de l'avis est obligatoire",
  "User not found": "Ce compte n'existe pas ou plus",
  "No fields to update": "Aucune modification à enregistrer",
  "invalid role": "Ce rôle n'existe pas",
  "forbidden to set admin role": "Seul un administrateur peut donner le rôle administrateur",
  "File too large": "L'image ne doit pas dépasser 10 Mo",
  "Database not ready": "Le serveur démarre, réessayez dans quelques secondes",
};

/** Default message for each HTTP code */
const DEFAULT_MESSAGES: Record<number, string> = {
  400: "Certaines informations sont invalides",
  401: "Vous devez être connecté pour faire cette action",
  403: "Vous n'avez pas le droit de faire cette action",
  404: "Cet élément n'existe pas ou plus",
  409: "Cet élément existe déjà",
};

/** Messages of a route, when they say more than the default ones */
const CONTEXT_MESSAGES = {
  login: {
    400: "Renseignez votre email et votre mot de passe",
    401: "Email ou mot de passe incorrect",
  },
  register: {
    400: "Données d'inscription invalides",
    409: "Un compte existe déjà avec cet email",
  },
  resetPassword: {
    400: "Le lien de réinitialisation est invalide ou a expiré",
  },
  property: {
    403: "Seuls les propriétaires peuvent ajouter ou modifier un logement",
    404: "Ce logement n'existe pas ou plus",
    409: "Un logement existe déjà avec cet identifiant",
  },
  rating: {
    400: "La note doit être un nombre entier entre 1 et 5",
    404: "Ce logement n'existe pas ou plus",
  },
  favorite: {
    404: "Ce logement n'existe pas ou plus",
  },
  user: {
    404: "Cet utilisateur n'existe pas",
    409: "Cet utilisateur existe déjà",
  },
  upload: {
    400: "Le fichier doit être une image",
    403: "Seuls les propriétaires peuvent envoyer des images",
    404: "Ce logement n'existe pas ou plus",
  },
} satisfies Record<string, Record<number, string>>;

/** Where the error happened, to choose the message: "login", "property", "upload"… */
export type ErrorContext = keyof typeof CONTEXT_MESSAGES;

/**
 * Example: errorMessage(401, "login") → "Email ou mot de passe incorrect"
 * backendError: the backend's message, e.g. "title is required" → "Le titre est obligatoire"
 *
 * @param status - HTTP code of the answer (0: the backend can't be reached)
 * @param context - where the error happened (login, property, upload…)
 * @param backendError - message of the backend, translated when it is known
 * @returns the message in French to show
 */
export function errorMessage(status: number, context?: ErrorContext, backendError?: string): string {
  const contextMessages: Record<number, string> = context ? CONTEXT_MESSAGES[context] : {};
  return (
    // "?" and not "&&": with backendError = "" (statusText of an HTTP/2 answer),
    // "&&" would give "" and "??" would keep it (only null/undefined go to the next message)
    (backendError ? BACKEND_MESSAGES[backendError] : undefined) ??
    contextMessages[status] ??
    DEFAULT_MESSAGES[status] ??
    NETWORK_ERROR_MESSAGE
  );
}

// ----------------------------------------------------------------------------
// Display
// ----------------------------------------------------------------------------

/** Example: ROLE_LABELS["owner"] → "Propriétaire" */
export const ROLE_LABELS: Record<Role, string> = {
  owner: "Propriétaire",
  client: "Voyageur",
  admin: "Administrateur",
};

/**
 * Price of a night, written like the mockups ("100€": no space before "€").
 * Example: formatPrice(95) → "95€", formatPrice(89.5) → "89,50€" (2 decimals when there are
 * cents, never "89,5€"), formatPrice(1200) → "1 200€".
 * Used by the cards (CardProperty) and the page of a property.
 *
 * @param price - price in euros
 * @returns the price written the French way
 */
export function formatPrice(price: number): string {
  const amount = price.toLocaleString("fr-FR", {
    minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${amount}€`;
}

/**
 * Example: formatDate("2026-11-26 13:56:34") → "26 novembre 2026"
 * (The backend gives the dates of SQLite, in UTC time and without "T" nor "Z":
 * they are completed so that every browser reads them the same way)
 *
 * @param date - date given by the backend
 * @returns the date in French, or "" when there is none
 */
export function formatDate(date: string | null | undefined): string {
  if (!date) return "";
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(date) ? `${date.replace(" ", "T")}Z` : date;
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  });
}

/**
 * URL of the page of a property: /property/appartement-cosy (its slug, readable).
 * Only the slug: the page doesn't accept an id (see app/(protected)/property/[slug]/page.tsx).
 *
 * @param property - the property (only its slug is used)
 * @returns the address of its page
 */
export function propertyUrl(property: Pick<Property, "slug">): string {
  return `/property/${encodeURIComponent(property.slug)}`;
}

/**
 * Photos of the gallery of a property page: the cover first, then the other pictures.
 * The 20 properties of the backend's seed have their cover in `pictures` (data/properties.json),
 * but a property added with the form only has its "Image du logement" there: the backend
 * keeps the "Image de couverture" in `cover` only. Without this, the cover chosen by the host
 * would be on the card of the homepage but never on the page of the property.
 * The cover is never shown twice (it is removed from the other pictures).
 *
 * @param property - the property (its cover and its pictures)
 * @returns the URLs of the photos, the cover first
 */
export function galleryPictures(property: Pick<PropertyDetail, "cover" | "pictures">): string[] {
  const pictures = property.pictures ?? [];
  if (!property.cover) return pictures;
  return [property.cover, ...pictures.filter((url) => url !== property.cover)];
}
