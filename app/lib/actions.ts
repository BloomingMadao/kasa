"use server";

/**
 * ============================================================================
 *  SERVER ACTIONS (the functions called by the forms)
 * ============================================================================
 *  "use server" at the top of the file: all these functions run on the
 *  SERVER, even when they are called from a client component.
 *  They bridge a form (which sends FormData) and api.ts
 *  (which expects an object { email, password, ... }).
 * ============================================================================
 */

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  login,
  register,
  createProperty,
  addRating,
  addFavorite,
  removeFavorite,
  getCurrentUser,
  TOKEN_COOKIE_NAME,
  USER_COOKIE_NAME,
} from "@/app/lib/api";
import type { ApiError, AuthData } from "@/app/lib/types";
import { propertyUrl } from "@/app/lib/utils";
import { EQUIPMENTS, MAX_PICTURES, MAX_TAG_LENGTH, POSTAL_CODE_REGEX } from "@/app/lib/property-form";

/** Role of the new accounts. "owner": every member can add a property (the Header shows
 *  "Ajouter un logement" to everyone, and the sign-up page says "partagez vos propres lieux").
 *  Put "client" to create accounts that can't add properties. */
const SIGNUP_ROLE = "owner";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** What the action returns to the form when there's an error */
export type AuthFormState =
  | {
      message: string; // general message, e.g. "Email ou mot de passe incorrect"
      errors: string[]; // details of validation errors (password too short...)
      values: Record<string, string>; // what the user had typed, to pre-fill the fields
    }
  | undefined;

/** Expiry date of a JWT token: its "exp" field (seconds since 1970), 7 days by default.
 *  (The token is not checked here: only the backend can, with its secret JWT_SECRET) */
function tokenExpiry(token: string): Date {
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
    if (typeof payload.exp === "number") return new Date(payload.exp * 1000);
  } catch {
    // not a JWT: default value below
  }
  return new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
}

/** Stores the session in 2 cookies: the JWT token (api.ts sends it to the backend on every
 *  call) and the user (name, picture, role: read by getCurrentUser in api.ts) */
async function saveSession({ token, user }: AuthData): Promise<void> {
  const cookieStore = await cookies();
  const options = {
    httpOnly: true, // the browser's JavaScript cannot read the cookie (security)
    secure: process.env.NODE_ENV === "production", // HTTPS required in production
    sameSite: "lax" as const,
    path: "/", // valid across the whole site
    // The cookies disappear when the token expires (7 days for the backend):
    // the user is then logged out, and proxy.ts sends them to the login page
    expires: tokenExpiry(token),
  };
  cookieStore.set(TOKEN_COOKIE_NAME, token, options);
  cookieStore.set(USER_COOKIE_NAME, JSON.stringify(user), options);
}

/** Turns an API error into a state for the form */
function toFormState(response: ApiError, values: Record<string, string>): AuthFormState {
  return { message: response.message, errors: [], values };
}

/** Text of a form field, without the spaces around it ("" if the field is missing) */
function getText(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

/**
 * Login form
 *
 * @param _previousState - state returned last time (not used, required by useActionState)
 * @param formData - fields email and password
 * @returns the error and what was typed; on success, no return: redirect to /homepage
 */
export async function loginAction(
  _previousState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  // 1. Read the form fields (thanks to their "name" attribute)
  const email = getText(formData, "email");
  const password = String(formData.get("password") ?? ""); // not trimmed: a space can be part of it

  // 2. Call the API (mock or real backend, depending on .env.local)
  const response = await login({ email, password });

  // 3. Error: send the message back to the form, which will display it
  if (!response.success) {
    return toFormState(response, { email });
  }

  // 4. Success: keep the session, then go to the homepage
  //    (redirect() works by throwing an error: Next.js catches it and changes the page)
  await saveSession(response.data);
  redirect("/homepage");
}

/**
 * Sign-up form
 *
 * @param _previousState - state returned last time (not used, required by useActionState)
 * @param formData - fields lastname, firstname, email, password, terms
 * @returns the errors and what was typed; on success, no return: redirect to /homepage
 */
export async function registerAction(
  _previousState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  // 1. Read the form fields
  const lastname = getText(formData, "lastname");
  const firstname = getText(formData, "firstname");
  const email = getText(formData, "email");
  const password = String(formData.get("password") ?? "");
  // A checkbox is in the FormData only when it is checked
  const termsAccepted = formData.get("terms") !== null;
  // What the user had typed (and the checked box), to pre-fill the form after an error
  const values = { lastname, firstname, email, terms: termsAccepted ? "on" : "" };

  // 2. Same rules as the backend (openapi.json). We check them here to give
  //    a precise message (the backend only says "Validation error").
  //    The terms of use: only the front checks them (the backend doesn't know about them).
  //    We RETURN an error to the form (we don't "throw"): it shows up in the <Alert>.
  const errors: string[] = [];
  if (!lastname) errors.push("Le nom est obligatoire");
  if (!firstname) errors.push("Le prénom est obligatoire");
  if (!EMAIL_REGEX.test(email)) errors.push("L'email n'est pas valide");
  if (password.length < 6) errors.push("Le mot de passe doit contenir au moins 6 caractères");
  if (!termsAccepted) errors.push("Vous devez accepter les conditions générales d’utilisation");
  if (errors.length > 0) {
    return { message: "Données d'inscription invalides", errors, values };
  }

  // 3. Call the API. The backend only has a "name" field: we put "Prénom Nom" in it
  //    (it's the name shown on the site, e.g. under a rating)
  const response = await register({
    name: `${firstname} ${lastname}`,
    email,
    password,
    role: SIGNUP_ROLE,
  });

  // 4. Error: send back the message (and what had been typed, except the password)
  if (!response.success) {
    return toFormState(response, values);
  }

  // 5. Success: the user is signed up AND logged in (the backend returns a token)
  await saveSession(response.data);
  redirect("/homepage");
}

/**
 * "Déconnexion": deletes the cookies of the session, then back to the login page.
 * `<form action={logout}><Button type="submit">Se déconnecter</Button></form>`
 *
 * @returns nothing: redirect to /login
 */
export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(TOKEN_COOKIE_NAME);
  cookieStore.delete(USER_COOKIE_NAME);
  redirect("/login");
}

/** What the user typed in the "Ajouter une propriété" form, sent back after an error
 *  to fill the fields again (the images and the categories stay in the page: React state) */
export type PropertyFormValues = {
  title: string;
  description: string;
  postalCode: string;
  location: string;
  price: string;
  hostName: string;
  equipments: string[];
};

/** What the property action returns to the form (error) */
export type PropertyFormState =
  | {
      message: string;
      errors: string[];
      values: PropertyFormValues;
    }
  | undefined;

/** The values of a field sent several times (checkboxes, list of images...), without the empty ones */
function getTexts(formData: FormData, name: string): string[] {
  return formData
    .getAll(name)
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean);
}

/** URL of an image sent by /api/upload: "/uploads/…" (backend) or "/api/mock-uploads/…" (mock).
 *  Any other URL is refused: next/image only shows the images of this site and of the sites
 *  listed in next.config.ts, a link to another site would break the pages */
const UPLOADED_IMAGE = /^\/(uploads|api\/mock-uploads)\/[\w.-]+$/;

/**
 * "Ajouter une propriété" form (app/components/AddPropertyForm). Names of the fields (name="..."):
 * - title, description, postalCode, location, price (price per night, in euros)
 * - cover, pictures (one per image), hostPicture: URLs given by /api/upload
 *   (the files are sent before, as soon as they are chosen: see app/api/upload/route.ts)
 * - hostName: name of the host (filled with the name of the account)
 * - equipments: one checkbox per equipment (value="WIFI"...)
 * - tags: one hidden field per selected category
 * Backlog: required fields (title, description, location, price, photos, equipments),
 * checked here even if the page already checks them (the page can be bypassed).
 *
 * @param _previousState - state returned last time (not used, required by useActionState)
 * @param formData - the fields of the form (see above)
 * @returns the errors and what was typed; on success, no return: redirect to the page of the new property
 */
export async function createPropertyAction(
  _previousState: PropertyFormState,
  formData: FormData
): Promise<PropertyFormState> {
  // 1. Read the form fields.
  //    getAll: there's one "equipments" box, one "pictures" field... PER item
  const values: PropertyFormValues = {
    title: getText(formData, "title"),
    description: getText(formData, "description"),
    postalCode: getText(formData, "postalCode"),
    location: getText(formData, "location"),
    price: getText(formData, "price"),
    hostName: getText(formData, "hostName"),
    equipments: getTexts(formData, "equipments"),
  };
  const cover = getText(formData, "cover");
  const pictures = getTexts(formData, "pictures");
  const hostPicture = getText(formData, "hostPicture");
  const tags = [...new Set(getTexts(formData, "tags"))]; // without duplicates

  // 2. The logged-in user: the default host of the property
  const user = await getCurrentUser();
  if (!user) {
    return { message: "Connectez-vous pour ajouter un logement", errors: [], values };
  }

  // 3. Check the fields (the browser's "required" can be bypassed).
  //    Price: "89,50" (French) → 89.5. The spaces are removed ("1 200" → 1200)
  const price = Number(values.price.replace(",", ".").replace(/\s/g, ""));
  const hostPictureIsValid = !hostPicture || hostPicture === user.picture || UPLOADED_IMAGE.test(hostPicture);
  const errors: string[] = [];
  if (!values.title) errors.push("Le titre est obligatoire");
  if (!values.description) errors.push("La description est obligatoire");
  if (!POSTAL_CODE_REGEX.test(values.postalCode)) errors.push("Le code postal doit contenir 5 chiffres");
  if (!values.location) errors.push("La localisation est obligatoire");
  if (!values.price) errors.push("Le prix par nuit est obligatoire");
  else if (!Number.isFinite(price) || price <= 0) errors.push("Le prix par nuit doit être un nombre positif");
  if (!cover) errors.push("Ajoutez une image de couverture");
  if (pictures.length === 0) errors.push("Ajoutez au moins une image du logement");
  if (pictures.length > MAX_PICTURES) errors.push(`Ajoutez ${MAX_PICTURES} images du logement au maximum`);
  if ([cover, ...pictures].some((url) => url && !UPLOADED_IMAGE.test(url)) || !hostPictureIsValid) {
    errors.push("Une des images n'est pas valide\u00a0: ajoutez-la de nouveau");
  }
  if (!values.hostName) errors.push("Le nom de l'hôte est obligatoire");
  if (values.equipments.length === 0) errors.push("Cochez au moins un équipement");
  // Backlog: "Liste prédéfinie d'équipements"
  if (values.equipments.some((equipment) => !(EQUIPMENTS as readonly string[]).includes(equipment))) {
    errors.push("Un des équipements n'est pas dans la liste");
  }
  if (tags.some((tag) => tag.length > MAX_TAG_LENGTH)) {
    errors.push(`Une catégorie ne peut pas dépasser ${MAX_TAG_LENGTH} caractères`);
  }
  if (errors.length > 0) {
    return { message: "Le logement n'a pas pu être ajouté", errors, values };
  }

  // 4. The host: the account itself if its name and photo were left as they were (host_id).
  //    Otherwise host { name, picture }: the backend finds the user with this name and photo,
  //    or creates one
  const isAccount = values.hostName === user.name && hostPicture === (user.picture ?? "");
  const host = isAccount
    ? { host_id: user.id }
    : { host: { name: values.hostName, ...(hostPicture && { picture: hostPicture }) } };

  // 5. Call the API. The backend has only one "location" field: "Paris 17e (75017)"
  const response = await createProperty({
    title: values.title,
    description: values.description,
    location: `${values.location} (${values.postalCode})`,
    price_per_night: price,
    cover,
    pictures,
    equipments: values.equipments,
    tags,
    ...host,
  });

  // 6. Error: send back the message, the form keeps what was typed
  if (!response.success) {
    return { message: response.message, errors: [], values };
  }

  // 7. Success: the pages that display properties will need to re-render,
  //    then go to the page of the new property (the API returns it, with its slug).
  //    ?added=1: the page shows "Votre logement a bien été ajouté" (FlashAlert)
  revalidatePath("/", "layout");
  redirect(`${propertyUrl(response.data)}?added=1`);
}

/** What the rating action returns to the form (success OR error) */
export type RatingFormState =
  | {
      success: boolean; // true = rating added (e.g. "Merci pour votre avis"), false = error
      message: string;
      errors: string[];
      values: Record<string, string>;
    }
  | undefined;

/**
 * "Donner un avis" form of a property. Fields: score (1 to 5), comment.
 * The id of the property is given with bind, in the client component of the form:
 *   useActionState(addRatingAction.bind(null, propertyId), undefined)
 *
 * @param propertyId - id of the property (given with bind)
 * @param _previousState - state returned last time (not used, required by useActionState)
 * @param formData - fields score and comment
 * @returns the error, or success: true
 */
export async function addRatingAction(
  propertyId: string,
  _previousState: RatingFormState,
  formData: FormData
): Promise<RatingFormState> {
  // 1. Read the form fields
  const score = Number(getText(formData, "score"));
  const comment = getText(formData, "comment");
  const values = { score: getText(formData, "score"), comment };

  // 2. Check the score
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return { success: false, message: "Choisissez une note entre 1 et 5", errors: [], values };
  }

  // 3. The API needs the id of the author: it comes from the session, never from the form
  //    (the backend doesn't check who sends the rating: never trust a user_id sent by the page)
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, message: "Connectez-vous pour donner votre avis", errors: [], values };
  }

  // 4. Call the API
  const response = await addRating(propertyId, { user_id: user.id, score, ...(comment && { comment }) });
  if (!response.success) {
    return { success: false, message: response.message, errors: [], values };
  }

  // 5. Success: the page re-renders with the new average and the new rating
  revalidatePath("/", "layout");
  return { success: true, message: "Merci pour votre avis !", errors: [], values: {} };
}

/**
 * Heart of a property: adds it to the favorites of the logged-in user, or removes it.
 * Called from a client component, e.g.:
 *   const result = await toggleFavoriteAction(property.id, isFavorite)
 *   if (result.error) ... (show the message)
 *
 * @param propertyId - id of the property
 * @param isFavorite - true: it is a favorite now, so it is removed
 * @returns an empty object on success, otherwise { error } with the message to show
 */
export async function toggleFavoriteAction(
  propertyId: string,
  isFavorite: boolean
): Promise<{ error?: string }> {
  const response = isFavorite ? await removeFavorite(propertyId) : await addFavorite(propertyId);
  if (!response.success) return { error: response.message };

  // The pages that show the hearts and the favorites list will re-render
  revalidatePath("/", "layout");
  return {};
}
