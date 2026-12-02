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
  uploadImage,
  addRating,
  addFavorite,
  removeFavorite,
  getCurrentUser,
  TOKEN_COOKIE_NAME,
  USER_COOKIE_NAME,
} from "@/app/lib/api";
import type { ApiError, AuthData } from "@/app/lib/types";
import { propertyUrl } from "@/app/lib/utils";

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

/** Login form */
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

/** Sign-up form */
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

/** "Déconnexion": deletes the cookies of the session, then back to the login page.
 *  <form action={logout}><Button type="submit">Se déconnecter</Button></form> */
export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete(TOKEN_COOKIE_NAME);
  cookieStore.delete(USER_COOKIE_NAME);
  redirect("/login");
}

/** What the user typed in the "Ajouter un logement" form */
export type PropertyFormValues = {
  title: string;
  description: string;
  location: string;
  price: string;
  cover: string;
  pictures: string[];
  equipments: string[];
  tags: string[];
};

/** What the property action returns to the form (error) */
export type PropertyFormState =
  | {
      success: boolean;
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

/** The files of an <input type="file">, without the empty one sent when no file was chosen */
function getFiles(formData: FormData, name: string): File[] {
  return formData.getAll(name).filter((value): value is File => value instanceof File && value.size > 0);
}

/**
 * "Ajouter un logement" form. Names of the fields (name="..."):
 *  - title (required), description, location, price (price per night, in euros)
 *  - cover: URL of the cover image, and/or coverFile: an image file (<input type="file">)
 *  - pictures: one field per image URL (Input variant "add_image" / "delete_image"),
 *    and/or pictureFiles: image files (<input type="file" multiple>)
 *  - equipments: one checkbox per equipment (Input variant "checkbox", value="Wi-Fi"...)
 *  - tags: one hidden field per tag (<input type="hidden" name="tags" value="...">)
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
    location: getText(formData, "location"),
    price: getText(formData, "price"),
    cover: getText(formData, "cover"),
    pictures: getTexts(formData, "pictures"),
    equipments: getTexts(formData, "equipments"),
    tags: getTexts(formData, "tags"),
  };
  const coverFile = getFiles(formData, "coverFile")[0];
  const pictureFiles = getFiles(formData, "pictureFiles");

  // 2. Check the fields (the browser's "required" can be bypassed)
  //    (an empty price is allowed: the backend then puts 80 € per night)
  const price = Number(values.price.replace(",", ".")); // "89,50" → 89.5
  const errors: string[] = [];
  if (!values.title) errors.push("Le titre est obligatoire");
  if (values.price && (!Number.isFinite(price) || price <= 0)) errors.push("Le prix par nuit doit être un nombre positif");
  if ([coverFile, ...pictureFiles].some((file) => file && !file.type.startsWith("image/"))) {
    errors.push("Seules les images sont acceptées (JPG, PNG, WebP...)");
  }
  if (errors.length > 0) {
    return { success: false, message: "Le logement n'a pas pu être ajouté", errors, values };
  }

  // 3. The backend requires the host of the property (host_id): the logged-in user
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, message: "Connectez-vous pour ajouter un logement", errors: [], values };
  }

  // 4. Send the image files first: the backend gives back a URL for each one,
  //    used like a URL typed in the form
  let cover = values.cover;
  if (coverFile) {
    const upload = await uploadImage(coverFile, "property-cover");
    if (!upload.success) return { success: false, message: upload.message, errors: [], values };
    cover = upload.data.url;
  }
  const pictures = [...values.pictures];
  for (const file of pictureFiles) {
    const upload = await uploadImage(file, "property-picture");
    if (!upload.success) return { success: false, message: upload.message, errors: [], values };
    pictures.push(upload.data.url);
  }

  // 5. Call the API (the empty optional fields are not sent)
  const response = await createProperty({
    title: values.title,
    host_id: user.id,
    ...(values.description && { description: values.description }),
    ...(values.location && { location: values.location }),
    ...(values.price && { price_per_night: price }),
    ...(cover && { cover }),
    pictures,
    equipments: values.equipments,
    tags: values.tags,
  });

  // 6. Error: send back the message, the form keeps what was typed
  if (!response.success) {
    return { success: false, message: response.message, errors: [], values };
  }

  // 7. Success: the pages that display properties will need to re-render,
  //    then go to the page of the new property (the API returns it, with its slug)
  revalidatePath("/", "layout");
  redirect(propertyUrl(response.data));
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
