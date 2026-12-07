/**
 * ============================================================================
 *  API — THE ONLY FILE YOUR PAGES SHOULD USE
 * ============================================================================
 *  Each function looks at the USE_MOCK variable in the .env.local file:
 *    - USE_MOCK=true  → returns the fake data (mock-api.ts)
 *    - USE_MOCK=false → calls the real backend (URL_API)
 *  In both cases, the response has EXACTLY the same shape (see types.ts):
 *    { success: true,  data: ... }
 *    { success: false, status: 404, message: "...", error: "..." }
 *
 *  ⚠️ These functions are meant for the SERVER side only:
 *     - in a Server Component (a page/component WITHOUT "use client")
 *     - or in a Server Action ("use server")
 *     The USE_MOCK and URL_API variables don't exist in the browser.
 * ============================================================================
 */

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import * as mock from "./mock-api";
import type {
  ApiResponse,
  AuthData,
  AuthUser,
  CreatePropertyBody,
  CreateUserBody,
  DeleteImagesBody,
  DeleteImagesData,
  LoginBody,
  OkData,
  PasswordResetData,
  Property,
  PropertyDetail,
  Rating,
  RatingBody,
  RatingsSummary,
  RegisterBody,
  ResetPasswordBody,
  UpdatePropertyBody,
  UpdateUserBody,
  UploadData,
  UploadPurpose,
  UserPublic,
} from "./types";
import { errorMessage, NETWORK_ERROR_MESSAGE, type ErrorContext } from "./utils";

const USE_MOCK = process.env.USE_MOCK?.trim() === "true";
/** Without the final "/" (http://localhost:8000/ → http://localhost:8000) */
const API_URL = (process.env.URL_API ?? "http://localhost:8000").trim().replace(/\/+$/, "");

/** Name of the cookie in which the JWT token is stored after login */
export const TOKEN_COOKIE_NAME = "token";

/** Name of the cookie with the logged-in user (name, picture, role…), see getCurrentUser() */
export const USER_COOKIE_NAME = "user";

/** The token of the logged-in user (cookie), or undefined */
async function getToken(): Promise<string | undefined> {
  return (await cookies()).get(TOKEN_COOKIE_NAME)?.value;
}

/**
 * Sends a request to the REAL backend (used only if USE_MOCK=false).
 * Automatically adds the JWT token (read from the "token" cookie) if there is one.
 * context: the route, to give the right French message in case of error (see utils.ts).
 * If the backend refuses this token (401), sends the user back to the login page (see checkSession).
 */
async function request<T>(
  path: string,
  context?: ErrorContext,
  method: "GET" | "POST" | "PATCH" | "DELETE" = "GET",
  body?: unknown
): Promise<ApiResponse<T>> {
  const token = await getToken();
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  // A FormData (file upload) is sent as it is: fetch adds the right Content-Type itself
  if (body !== undefined && !(body instanceof FormData)) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body instanceof FormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store", // always fresh data
    });
  } catch {
    // The backend can't be reached: stopped, or wrong URL_API in .env.local
    return { success: false, status: 0, message: NETWORK_ERROR_MESSAGE, error: "NETWORK_ERROR" };
  }

  // 204 No Content (e.g. DELETE /api/properties/:id): nothing to read
  const json: unknown = response.status === 204 ? undefined : await response.json().catch(() => undefined);

  if (!response.ok) {
    const error =
      json && typeof json === "object" && "error" in json && typeof json.error === "string"
        ? json.error
        : response.statusText;
    return checkSession({
      success: false,
      status: response.status,
      message: errorMessage(response.status, context, error),
      error,
    });
  }
  return { success: true, data: json as T };
}

/**
 * The backend refused our token (401 "authentication required"): it has expired, or it was
 * signed with another JWT_SECRET. Without this, the user would stay "logged in" with a dead
 * cookie: every page would fail, and proxy.ts would keep sending them away from the login page.
 * → back to the login page with ?expired=1: proxy.ts deletes the cookies there.
 * Only when a token was sent: a wrong password at login is also a 401, but it must stay
 * a message in the form. Used for the real backend (request) AND the mock (fromMock).
 * (redirect() works by throwing an error: it must stay outside any try / catch)
 */
async function checkSession<T>(response: ApiResponse<T>): Promise<ApiResponse<T>> {
  if (!response.success && response.status === 401 && (await getToken())) {
    redirect("/login?expired=1");
  }
  return response;
}

/** Response of the mock, with the same session check as the real backend */
async function fromMock<T>(response: Promise<ApiResponse<T>>): Promise<ApiResponse<T>> {
  return checkSession(await response);
}

// ----------------------------------------------------------------------------
// Images: the backend returns paths like "/uploads/abc.jpg".
// To display them, URL_API is added in front. Full URLs (https://…) stay as they are.
// ----------------------------------------------------------------------------

function absoluteUrl<T extends string | null | undefined>(url: T): T {
  if (!url || /^https?:\/\//.test(url)) return url;
  return `${API_URL}${url.startsWith("/") ? "" : "/"}${url}` as T;
}

function withImages<T extends Property & { pictures?: string[] }>(property: T): T {
  return {
    ...property,
    cover: absoluteUrl(property.cover),
    ...(property.pictures && { pictures: property.pictures.map((url) => absoluteUrl(url)) }),
    ...(property.host && { host: { ...property.host, picture: absoluteUrl(property.host.picture) } }),
  };
}

function withUserImage<T extends { picture?: string | null }>(user: T): T {
  return { ...user, picture: absoluteUrl(user.picture) };
}

/** Applies a change to the data of a successful response (errors stay as they are) */
function mapData<T, U>(response: ApiResponse<T>, change: (data: T) => U): ApiResponse<U> {
  return response.success ? { success: true, data: change(response.data) } : response;
}

// ============================================================================
//  AUTHENTICATION
// ============================================================================

/**
 * Sign up — POST /auth/register
 *
 * @param body - name, email, password (and picture)
 * @returns the user and its token, or the error
 */
export async function register(body: RegisterBody): Promise<ApiResponse<AuthData>> {
  if (USE_MOCK) return mock.register(body);
  const response = await request<AuthData>("/auth/register", "register", "POST", body);
  return mapData(response, (data) => ({ ...data, user: withUserImage(data.user) }));
}

/**
 * Log in — POST /auth/login
 *
 * @param body - email and password
 * @returns the user and its token, or the error (401: wrong email or password)
 */
export async function login(body: LoginBody): Promise<ApiResponse<AuthData>> {
  if (USE_MOCK) return mock.login(body);
  const response = await request<AuthData>("/auth/login", "login", "POST", body);
  return mapData(response, (data) => ({ ...data, user: withUserImage(data.user) }));
}

/**
 * "Mot de passe oublié": asks for a reset link — POST /auth/request-reset
 * (always a success, whether the email exists or not)
 *
 * @param email - email of the account
 * @returns a success, with the link only in development
 */
export async function requestPasswordReset(email: string): Promise<ApiResponse<PasswordResetData>> {
  if (USE_MOCK) return mock.requestPasswordReset(email);
  return request("/auth/request-reset", undefined, "POST", { email });
}

/**
 * New password with the token of the reset link — POST /auth/reset-password
 *
 * @param body - token of the link and new password
 * @returns ok, or the error (token expired…)
 */
export async function resetPassword(body: ResetPasswordBody): Promise<ApiResponse<OkData>> {
  if (USE_MOCK) return mock.resetPassword(body);
  return request("/auth/reset-password", "resetPassword", "POST", body);
}

/**
 * The logged-in user (name, picture, role…), or null.
 * The backend has no "who am I" route: the user is saved in a cookie at login
 * (see saveSession in actions.ts). The rights are still checked by the backend with the token.
 * cache (React): during the display of ONE page, several components can ask for it:
 * the cookie is only read once.
 *
 * @returns the user saved at login, or null when nobody is logged in
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const cookieStore = await cookies();
  if (!cookieStore.has(TOKEN_COOKIE_NAME)) return null;
  try {
    return JSON.parse(cookieStore.get(USER_COOKIE_NAME)?.value ?? "null") as AuthUser | null;
  } catch {
    return null;
  }
});

// ============================================================================
//  PROPERTIES
// ============================================================================

/**
 * All the properties (without pictures, equipments or tags) — GET /api/properties
 *
 * @returns the list of the properties, or the error
 */
export async function getProperties(): Promise<ApiResponse<Property[]>> {
  if (USE_MOCK) return mock.getProperties();
  return mapData(await request<Property[]>("/api/properties", "property"), (data) => data.map(withImages));
}

/**
 * A property with all its details — GET /api/properties/:id
 * cache (React): the page and generateMetadata can both ask for it: only one request.
 *
 * @param propertyId - id of the property, e.g. "c67ab8a7"
 * @returns the property with its pictures, equipments, tags and host, or the error (404)
 */
export const getProperty = cache(async (propertyId: string): Promise<ApiResponse<PropertyDetail>> => {
  if (USE_MOCK) return mock.getProperty(propertyId);
  const response = await request<PropertyDetail>(`/api/properties/${encodeURIComponent(propertyId)}`, "property");
  return mapData(response, withImages);
});

/**
 * A property with all its details, found from its slug (URL /property/appartement-cosy).
 * The backend only finds a property by its id (GET /api/properties/:id), but the list
 * (GET /api/properties) gives the slug of each property: the slug is looked up in the list,
 * then the property is asked with its id.
 * cache (React): the page and generateMetadata can both ask for it: only one lookup.
 *
 * @param slug - end of the URL, e.g. "appartement-cosy"
 * @returns the property, or a 404 error when no property has this slug
 */
export const getPropertyBySlug = cache(async (slug: string): Promise<ApiResponse<PropertyDetail>> => {
  const list = await getProperties();
  if (!list.success) return list;
  const found = list.data.find((property) => property.slug === slug);
  if (!found) return { success: false, status: 404, message: errorMessage(404, "property"), error: "Property not found" };
  return getProperty(found.id);
});

/**
 * Create a property (owner or admin) — POST /api/properties
 *
 * @param body - title, description, location, price, images, equipments, tags, host
 * @returns the new property (with its slug), or the error (401, 403, 400…)
 */
export async function createProperty(body: CreatePropertyBody): Promise<ApiResponse<PropertyDetail>> {
  if (USE_MOCK) return fromMock(mock.createProperty(await getToken(), body));
  return mapData(await request<PropertyDetail>("/api/properties", "property", "POST", body), withImages);
}

/**
 * Update a property (owner or admin) — PATCH /api/properties/:id
 *
 * @param propertyId - id of the property
 * @param body - the fields to change (the others are kept)
 * @returns the updated property, or the error
 */
export async function updateProperty(
  propertyId: string,
  body: UpdatePropertyBody
): Promise<ApiResponse<PropertyDetail>> {
  if (USE_MOCK) return fromMock(mock.updateProperty(await getToken(), propertyId, body));
  const response = await request<PropertyDetail>(
    `/api/properties/${encodeURIComponent(propertyId)}`,
    "property",
    "PATCH",
    body
  );
  return mapData(response, withImages);
}

/**
 * Delete a property (owner or admin) — DELETE /api/properties/:id
 *
 * @param propertyId - id of the property
 * @returns a success (no data), or the error
 */
export async function deleteProperty(propertyId: string): Promise<ApiResponse> {
  if (USE_MOCK) return fromMock(mock.deleteProperty(await getToken(), propertyId));
  return request(`/api/properties/${encodeURIComponent(propertyId)}`, "property", "DELETE");
}

// ============================================================================
//  RATINGS
// ============================================================================

/**
 * The ratings of a property — GET /api/properties/:id/ratings
 *
 * @param propertyId - id of the property
 * @returns its ratings, the most recent first
 */
export async function getPropertyRatings(propertyId: string): Promise<ApiResponse<Rating[]>> {
  if (USE_MOCK) return mock.getPropertyRatings(propertyId);
  const response = await request<Rating[]>(`/api/properties/${encodeURIComponent(propertyId)}/ratings`, "rating");
  return mapData(response, (data) => data.map((rating) => ({ ...rating, user: withUserImage(rating.user) })));
}

/**
 * Rate a property — POST /api/properties/:id/ratings (returns the new average and all the ratings)
 *
 * @param propertyId - id of the property
 * @param body - score (1 to 5) and comment
 * @returns the new average, the number of ratings and the ratings
 */
export async function addRating(propertyId: string, body: RatingBody): Promise<ApiResponse<RatingsSummary>> {
  if (USE_MOCK) return mock.addRating(propertyId, body);
  const response = await request<RatingsSummary>(
    `/api/properties/${encodeURIComponent(propertyId)}/ratings`,
    "rating",
    "POST",
    body
  );
  return mapData(response, (data) => ({
    ...data,
    ratings: data.ratings.map((rating) => ({ ...rating, user: withUserImage(rating.user) })),
  }));
}

// ============================================================================
//  FAVORITES
// ============================================================================

/**
 * Add to the favorites of the logged-in user — POST /api/properties/:id/favorite
 *
 * @param propertyId - id of the property
 * @returns ok, or the error (401: not logged in)
 */
export async function addFavorite(propertyId: string): Promise<ApiResponse<OkData>> {
  if (USE_MOCK) return fromMock(mock.addFavorite(await getToken(), propertyId));
  return request(`/api/properties/${encodeURIComponent(propertyId)}/favorite`, "favorite", "POST");
}

/**
 * Remove from the favorites of the logged-in user — DELETE /api/properties/:id/favorite
 *
 * @param propertyId - id of the property
 * @returns ok, or the error
 */
export async function removeFavorite(propertyId: string): Promise<ApiResponse<OkData>> {
  if (USE_MOCK) return fromMock(mock.removeFavorite(await getToken(), propertyId));
  return request(`/api/properties/${encodeURIComponent(propertyId)}/favorite`, "favorite", "DELETE");
}

/**
 * The favorites of a user (yourself, or any user for an admin) — GET /api/users/:id/favorites
 *
 * @param userId - id of the user
 * @returns the favorite properties of the user
 */
export async function getUserFavorites(userId: number): Promise<ApiResponse<Property[]>> {
  if (USE_MOCK) return fromMock(mock.getUserFavorites(await getToken(), userId));
  return mapData(await request<Property[]>(`/api/users/${userId}/favorites`, "user"), (data) => data.map(withImages));
}

// ============================================================================
//  USERS
// ============================================================================

/**
 * All the users (admin) — GET /api/users
 *
 * @returns all the users, or the error (403: not admin)
 */
export async function getUsers(): Promise<ApiResponse<UserPublic[]>> {
  if (USE_MOCK) return fromMock(mock.getUsers(await getToken()));
  return mapData(await request<UserPublic[]>("/api/users", "user"), (data) => data.map(withUserImage));
}

/**
 * Create a user without email or password, e.g. a host (admin) — POST /api/users
 *
 * @param body - name and picture of the user
 * @returns the new user, or the error
 */
export async function createUser(body: CreateUserBody): Promise<ApiResponse<UserPublic>> {
  if (USE_MOCK) return fromMock(mock.createUser(await getToken(), body));
  return mapData(await request<UserPublic>("/api/users", "user", "POST", body), withUserImage);
}

/**
 * A user (yourself, or any user for an admin) — GET /api/users/:id
 *
 * @param userId - id of the user
 * @returns the user (without email for the others), or the error
 */
export async function getUser(userId: number): Promise<ApiResponse<UserPublic>> {
  if (USE_MOCK) return fromMock(mock.getUser(await getToken(), userId));
  return mapData(await request<UserPublic>(`/api/users/${userId}`, "user"), withUserImage);
}

/**
 * Update a user (yourself, or any user for an admin) — PATCH /api/users/:id
 *
 * @param userId - id of the user
 * @param body - the fields to change (name, picture…)
 * @returns the updated user, or the error
 */
export async function updateUser(userId: number, body: UpdateUserBody): Promise<ApiResponse<UserPublic>> {
  if (USE_MOCK) return fromMock(mock.updateUser(await getToken(), userId, body));
  return mapData(await request<UserPublic>(`/api/users/${userId}`, "user", "PATCH", body), withUserImage);
}

// ============================================================================
//  UPLOADS
// ============================================================================

/**
 * Send an image (owner or admin) — POST /api/uploads/image
 * data.url is the value to put in cover, pictures or picture.
 *
 * @param file - the image (10 MB at most on the backend)
 * @param purpose - what it is for: cover, picture of a property, photo of a user
 * @param propertyId - property the image belongs to (optional)
 * @returns its URL and file name, or the error (400: not an image)
 */
export async function uploadImage(
  file: File,
  purpose?: UploadPurpose,
  propertyId?: string
): Promise<ApiResponse<UploadData>> {
  if (USE_MOCK) return fromMock(mock.uploadImage(await getToken(), file, purpose, propertyId));
  const form = new FormData();
  form.append("file", file);
  if (purpose) form.append("purpose", purpose);
  if (propertyId) form.append("property_id", propertyId);
  return request("/api/uploads/image", "upload", "POST", form);
}

/**
 * Delete images and their references (owner or admin) — DELETE /api/uploads/images
 *
 * @param body - URLs or file names of the images
 * @returns the files deleted, not found, or in error
 */
export async function deleteImages(body: DeleteImagesBody): Promise<ApiResponse<DeleteImagesData>> {
  if (USE_MOCK) return fromMock(mock.deleteImages(await getToken(), body));
  return request("/api/uploads/images", undefined, "DELETE", body);
}
