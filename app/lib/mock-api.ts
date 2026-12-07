/**
 * ============================================================================
 *  FAKE API (MOCK)
 * ============================================================================
 *  Each function in this file mimics ONE backend route: it reads (or modifies)
 *  the data in mock-data.ts and returns EXACTLY what api.ts returns with the
 *  real backend: same data, same order, same HTTP codes, same error messages.
 *  (Written from the backend's code: middlewares/auth.js, services/*.js, controllers/*.js)
 *
 *  The routes that need a logged-in user receive the token (read by api.ts in
 *  the cookie), like the real backend receives it in the Authorization header.
 *  Mock tokens look like the real ones (JWT, valid 7 days), without a real signature.
 *
 *  ⚠️ Don't import this file in your pages: always go through api.ts,
 *     which automatically picks between this mock and the real backend.
 * ============================================================================
 */

import { connection } from "next/server";
import type {
  ApiError,
  ApiResponse,
  ApiSuccess,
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
  Role,
  UpdatePropertyBody,
  UpdateUserBody,
  UploadData,
  UploadPurpose,
  UserPublic,
} from "./types";
import { errorMessage, type ErrorContext } from "./utils";
import {
  favorites,
  MOCK_DELAY_MS,
  properties,
  ratings,
  users,
  type MockProperty,
  type MockUser,
} from "./mock-data";

/** "Mot de passe oublié" tokens (token → user id and expiry date), like the reset_token column */
const resetTokens: Record<string, { userId: number; expires: number }> = {};

/** An image "uploaded" in mock mode: its format and its bytes */
type MockImage = { type: string; bytes: ArrayBuffer };

/** The images "uploaded" in mock mode (file name → image), kept in the memory of the server,
 *  like the properties created in mock mode: lost when the server restarts.
 *  On globalThis: the route that shows them (app/api/mock-uploads/[name]/route.ts) is built
 *  apart from the pages, and could otherwise get its own empty copy of this file */
const globalStore = globalThis as typeof globalThis & { kasaMockImages?: Map<string, MockImage> };
const mockImages = (globalStore.kasaMockImages ??= new Map<string, MockImage>());

/** Memory kept for these images: beyond 50 MB, the oldest ones are forgotten */
const MOCK_IMAGES_MAX_SIZE = 50 * 1024 * 1024;

/** An image "uploaded" in mock mode, or undefined (unknown name, or forgotten).
 *  Only for app/api/mock-uploads/[name]/route.ts, the route that shows these images */
export function getMockImage(name: string): MockImage | undefined {
  return mockImages.get(name);
}

// ============================================================================
//  INTERNAL HELPERS
// ============================================================================

/** Called at the start of every mock function */
async function wait(): Promise<void> {
  // As with the real backend, the page is re-rendered on every visit
  // (otherwise Next.js could "freeze" the fake data at build time)
  await connection();
  // Simulates network response time
  await new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
}

/** Passes the data through JSON, as if it came from the network.
 *  (It also creates a copy: your page can't modify the mock data by mistake.) */
const toJson = <T>(value: T): T => (value === undefined ? value : JSON.parse(JSON.stringify(value)));

/** Success response */
function ok<T>(data: T): ApiSuccess<T> {
  return { success: true, data: toJson(data) };
}

/** Error response: error = the backend's message (English), message = the French one */
function fail(status: number, error: string, context?: ErrorContext): ApiError {
  return { success: false, status, error, message: errorMessage(status, context, error) };
}

/** Date and time like SQLite's CURRENT_TIMESTAMP: "2026-11-26 13:56:34" (UTC) */
const sqliteNow = () => new Date().toISOString().slice(0, 19).replace("T", " ");

/** Compares 2 texts like SQLite's ORDER BY (code of each character: "Z" before "a", "é" after "z") */
const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

const findUser = (id: number) => users.find((user) => user.id === Number(id));
/** Like SQLite "WHERE email = ?": the case counts ("Lea@kasa.fr" is not "lea@kasa.fr") */
const findUserByEmail = (email: string) => users.find((user) => user.email === email);
const findProperty = (id: string) => properties.find((property) => property.id === id);

// ----------------------------------------------------------------------------
// Tokens: same content as the backend's JWT ({ id, role, name, email, iat, exp }),
// encoded in base64url. The 3rd part is not a real signature: only this mock accepts it.
// ----------------------------------------------------------------------------

const TOKEN_DURATION_S = 7 * 24 * 60 * 60; // 7 days, like JWT_EXPIRES_IN in the backend

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

function signToken(user: MockUser): string {
  const iat = Math.floor(Date.now() / 1000);
  const payload = { id: user.id, role: user.role, name: user.name, email: user.email, iat, exp: iat + TOKEN_DURATION_S };
  return `${base64url({ alg: "HS256", typ: "JWT" })}.${base64url(payload)}.mock-signature`;
}

/** The logged-in user of the token, like the backend's middleware: no token, a wrong
 *  or an expired one → 401 "authentication required". (The backend trusts the token:
 *  the role and the id come from it, even if the user has changed since.) */
function authenticate(token: string | undefined): { id: number; role: Role } | ApiError {
  try {
    const [, payload, signature] = (token ?? "").split(".");
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (signature !== "mock-signature" || data.exp * 1000 < Date.now()) throw new Error("invalid token");
    return { id: data.id, role: data.role };
  } catch {
    return fail(401, "authentication required");
  }
}

/** True if authenticate() returned an error */
const isError = (value: object): value is ApiError => "success" in value;

const toAuthUser = ({ id, name, email, picture, role }: MockUser): AuthUser => ({ id, name, email, picture, role });
const toUserPublic = ({ id, name, picture, role }: MockUser): UserPublic => ({ id, name, picture, role });

/** A property in a list (SELECT p.* + the host) */
function toListItem(property: MockProperty): Property {
  const host = findUser(property.host_id);
  return {
    id: property.id,
    slug: property.slug,
    title: property.title,
    description: property.description,
    cover: property.cover,
    location: property.location,
    price_per_night: property.price_per_night,
    rating_avg: property.rating_avg,
    ratings_count: property.ratings_count,
    host: host ? { id: host.id, name: host.name, picture: host.picture } : undefined,
  };
}

/** A property with its pictures, equipments and tags.
 *  Sorted like the backend returns them (SQLite reads them through an index sorted by value). */
function toDetail(property: MockProperty): PropertyDetail {
  return {
    ...toListItem(property),
    pictures: [...property.pictures].sort(compareText),
    equipments: [...property.equipments].sort(compareText),
    tags: [...property.tags].sort(compareText),
  };
}

/** The ratings of a property, the most recent first, with their author
 *  (2 ratings of the same second: in the order they were added, like SQLite) */
function ratingsOf(propertyId: string): Rating[] {
  return ratings
    .filter((rating) => rating.property_id === propertyId)
    .sort((a, b) => compareText(b.created_at, a.created_at) || a.id - b.id)
    .flatMap((rating) => {
      const author = findUser(rating.user_id);
      if (!author) return []; // (JOIN users: a rating without author isn't listed)
      return [{
        id: rating.id,
        score: rating.score,
        comment: rating.comment,
        created_at: rating.created_at,
        user: { id: author.id, name: author.name, picture: author.picture },
      }];
    });
}

/** "Studio lumineux à Lyon" → "studio-lumineux-a-lyon", unique (-2, -3... if needed) */
function uniqueSlug(title: string, excludeId?: string): string {
  const base =
    String(title)
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/-{2,}/g, "-") || "property";
  let slug = base;
  for (let n = 2; properties.some((p) => p.slug === slug && p.id !== excludeId); n++) slug = `${base}-${n}`;
  return slug;
}

/** Removes from an array every element that matches a condition */
function removeWhere<T>(array: T[], predicate: (item: T) => boolean): void {
  for (let i = array.length - 1; i >= 0; i--) {
    if (predicate(array[i])) array.splice(i, 1);
  }
}

const has = (object: object, key: string) => Object.prototype.hasOwnProperty.call(object, key);

// ============================================================================
//  AUTHENTICATION  (/auth/...)
// ============================================================================

/** POST /auth/register */
export async function register(body: RegisterBody): Promise<ApiResponse<AuthData>> {
  await wait();
  const { name, email, password, picture = null } = body;
  // Another role than owner / client (even "admin") silently becomes "client"
  const role = body.role === "owner" || body.role === "client" ? body.role : "client";

  if (!name) return fail(400, "name is required", "register");
  if (!email) return fail(400, "email is required", "register");
  if (!password || String(password).length < 6) return fail(400, "password must be at least 6 characters", "register");
  if (findUserByEmail(email)) return fail(409, "email already registered", "register");

  const user: MockUser = { id: Math.max(0, ...users.map((u) => u.id)) + 1, name, email, picture, role, password };
  users.push(user);
  return ok({ token: signToken(user), user: toAuthUser(user) });
}

/** POST /auth/login */
export async function login(body: LoginBody): Promise<ApiResponse<AuthData>> {
  await wait();
  const { email, password } = body;
  if (!email || !password) return fail(400, "email and password are required", "login");

  const user = findUserByEmail(email);
  if (!user || !user.password || user.password !== String(password)) {
    return fail(401, "invalid credentials", "login");
  }
  return ok({ token: signToken(user), user: toAuthUser(user) });
}

/** POST /auth/request-reset (always ok: doesn't reveal whether the email exists).
 *  Outside production, the backend also returns the token (to test without email). */
export async function requestPasswordReset(email: string): Promise<ApiResponse<PasswordResetData>> {
  await wait();
  if (!email) return fail(400, "email is required");
  const token = crypto.randomUUID().replaceAll("-", "");
  const user = findUserByEmail(email);
  if (user) resetTokens[token] = { userId: user.id, expires: Date.now() + 60 * 60 * 1000 }; // 1 hour
  return ok({ ok: true, message: "If the email exists, a reset link has been sent.", token });
}

/** POST /auth/reset-password */
export async function resetPassword(body: ResetPasswordBody): Promise<ApiResponse<OkData>> {
  await wait();
  const { token, password } = body;
  if (!token || !password) return fail(400, "token and password are required", "resetPassword");
  if (String(password).length < 6) return fail(400, "password must be at least 6 characters", "resetPassword");
  const reset = resetTokens[token];
  const user = reset && reset.expires > Date.now() ? findUser(reset.userId) : undefined;
  if (!user) return fail(400, "invalid or expired token", "resetPassword");
  user.password = String(password);
  delete resetTokens[token];
  return ok({ ok: true });
}

// ============================================================================
//  PROPERTIES  (/api/properties/...)
// ============================================================================

/** GET /api/properties (sorted by title) */
export async function getProperties(): Promise<ApiResponse<Property[]>> {
  await wait();
  return ok([...properties].sort((a, b) => compareText(a.title, b.title)).map(toListItem));
}

/** GET /api/properties/:id */
export async function getProperty(propertyId: string): Promise<ApiResponse<PropertyDetail>> {
  await wait();
  const property = findProperty(propertyId);
  if (!property) return fail(404, "Property not found", "property");
  return ok(toDetail(property));
}

/** POST /api/properties (owner or admin) */
export async function createProperty(
  token: string | undefined,
  body: CreatePropertyBody
): Promise<ApiResponse<PropertyDetail>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (user.role !== "owner" && user.role !== "admin") return fail(403, "insufficient role", "property");
  if (!body.title) return fail(400, "title is required", "property");

  // Missing, 0 or invalid price: 80
  let price = Number(body.price_per_night);
  if (!Number.isFinite(price) || price <= 0) price = 80;

  // The host: host_id as it is, or found / created with host { name, picture }
  let hostId = body.host_id;
  if (!hostId && body.host?.name) {
    const hostPicture = body.host.picture || null;
    const found = users.find((u) => u.name === body.host?.name && u.picture === hostPicture);
    if (found) hostId = found.id;
    else {
      const host: MockUser = {
        id: Math.max(0, ...users.map((u) => u.id)) + 1,
        name: String(body.host.name),
        email: null,
        picture: hostPicture,
        role: "owner",
        password: null,
      };
      users.push(host);
      hostId = host.id;
    }
  }
  if (!hostId) return fail(400, "host_id or host{name,picture} is required", "property");
  if (!findUser(hostId)) return fail(500, "SQLITE_CONSTRAINT: FOREIGN KEY constraint failed", "property");

  const id = body.id || Math.random().toString(16).slice(2, 10);
  if (findProperty(id)) return fail(409, "Property with same id already exists", "property");

  const property: MockProperty = {
    id,
    slug: uniqueSlug(body.title),
    title: body.title,
    description: body.description ?? null,
    cover: body.cover ?? null,
    location: body.location ?? null,
    host_id: hostId,
    price_per_night: price,
    rating_avg: 0,
    ratings_count: 0,
    // Duplicates and empty values are ignored (INSERT OR IGNORE)
    pictures: [...new Set((body.pictures ?? []).filter(Boolean))],
    equipments: [...new Set((body.equipments ?? []).filter(Boolean))],
    tags: [...new Set((body.tags ?? []).filter(Boolean))],
  };
  properties.push(property);
  return ok(toDetail(property));
}

/** PATCH /api/properties/:id (owner or admin — any property: the backend doesn't check who the host is) */
export async function updateProperty(
  token: string | undefined,
  propertyId: string,
  body: UpdatePropertyBody
): Promise<ApiResponse<PropertyDetail>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (user.role !== "owner" && user.role !== "admin") return fail(403, "insufficient role", "property");

  // Only these fields are taken, the others are ignored
  const allowed = ["title", "description", "cover", "location", "host_id", "price_per_night"] as const;
  const changes = allowed.filter((key) => has(body, key));
  if (changes.length === 0) return fail(400, "No fields to update", "property");

  const property = findProperty(propertyId);
  if (!property) return fail(404, "Property not found", "property");
  if (has(body, "host_id") && !findUser(Number(body.host_id))) {
    return fail(500, "SQLITE_CONSTRAINT: FOREIGN KEY constraint failed", "property");
  }

  for (const key of changes) Object.assign(property, { [key]: body[key] });
  if (has(body, "title")) property.slug = uniqueSlug(String(body.title), propertyId);
  return ok(toDetail(property));
}

/** DELETE /api/properties/:id (owner or admin) — also deletes its ratings and favorites */
export async function deleteProperty(token: string | undefined, propertyId: string): Promise<ApiResponse> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (user.role !== "owner" && user.role !== "admin") return fail(403, "insufficient role", "property");
  if (!findProperty(propertyId)) return fail(404, "Property not found", "property");

  removeWhere(properties, (property) => property.id === propertyId);
  removeWhere(ratings, (rating) => rating.property_id === propertyId);
  removeWhere(favorites, (favorite) => favorite.property_id === propertyId);
  return ok(undefined); // 204: no content
}

// ============================================================================
//  RATINGS  (/api/properties/:id/ratings) — no login needed by the backend
// ============================================================================

/** GET /api/properties/:id/ratings (the most recent first) */
export async function getPropertyRatings(propertyId: string): Promise<ApiResponse<Rating[]>> {
  await wait();
  if (!findProperty(propertyId)) return fail(404, "Property not found", "rating");
  return ok(ratingsOf(propertyId));
}

/** POST /api/properties/:id/ratings — recomputes the average of the property */
export async function addRating(propertyId: string, body: RatingBody): Promise<ApiResponse<RatingsSummary>> {
  await wait();
  const score = Number(body.score);
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return fail(400, "score must be integer between 1 and 5", "rating");
  }
  if (!body.user_id) return fail(400, "user_id is required", "rating");
  const property = findProperty(propertyId);
  if (!property) return fail(404, "Property not found", "rating");
  if (!findUser(body.user_id)) return fail(404, "User not found", "rating");

  ratings.push({
    id: Math.max(0, ...ratings.map((rating) => rating.id)) + 1,
    property_id: propertyId,
    user_id: Number(body.user_id),
    score,
    comment: body.comment ?? null,
    created_at: sqliteNow(),
  });

  // New average (rounded to 1 decimal) and number of ratings, saved on the property
  const scores = ratings.filter((rating) => rating.property_id === propertyId).map((rating) => rating.score);
  property.rating_avg = Math.round((scores.reduce((sum, s) => sum + s, 0) / scores.length) * 10) / 10;
  property.ratings_count = scores.length;
  return ok({ rating_avg: property.rating_avg, ratings_count: property.ratings_count, ratings: ratingsOf(propertyId) });
}

// ============================================================================
//  FAVORITES
// ============================================================================

/** POST /api/properties/:id/favorite (logged-in user; adding twice changes nothing) */
export async function addFavorite(token: string | undefined, propertyId: string): Promise<ApiResponse<OkData>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (!findProperty(propertyId)) return fail(404, "Property not found", "favorite");
  if (!findUser(user.id)) return fail(404, "User not found", "favorite");
  if (!favorites.some((f) => f.user_id === user.id && f.property_id === propertyId)) {
    favorites.push({ user_id: user.id, property_id: propertyId, created_at: sqliteNow() });
  }
  return ok({ ok: true });
}

/** DELETE /api/properties/:id/favorite (logged-in user; removing twice changes nothing) */
export async function removeFavorite(token: string | undefined, propertyId: string): Promise<ApiResponse<OkData>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  removeWhere(favorites, (f) => f.user_id === user.id && f.property_id === propertyId);
  return ok({ ok: true });
}

/** GET /api/users/:id/favorites (self or admin; the most recent first) */
export async function getUserFavorites(token: string | undefined, userId: number): Promise<ApiResponse<Property[]>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (user.role !== "admin" && String(user.id) !== String(userId)) return fail(403, "forbidden");
  if (!findUser(userId)) return fail(404, "User not found", "user");
  return ok(
    favorites
      .map((favorite, index) => ({ favorite, index }))
      .filter(({ favorite }) => favorite.user_id === Number(userId))
      .sort((a, b) => compareText(b.favorite.created_at, a.favorite.created_at) || b.index - a.index)
      .flatMap(({ favorite }) => {
        const property = findProperty(favorite.property_id);
        return property ? [toListItem(property)] : [];
      })
  );
}

// ============================================================================
//  USERS  (/api/users/...)
// ============================================================================

/** GET /api/users (admin; the most recent first) */
export async function getUsers(token: string | undefined): Promise<ApiResponse<UserPublic[]>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (user.role !== "admin") return fail(403, "admin required");
  return ok([...users].sort((a, b) => b.id - a.id).map(toUserPublic));
}

/** POST /api/users (admin) — a user without email or password (e.g. a host) */
export async function createUser(token: string | undefined, body: CreateUserBody): Promise<ApiResponse<UserPublic>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (user.role !== "admin") return fail(403, "admin required");
  const { name, picture = null, role = "client" } = body;
  if (!name) return fail(400, "name is required", "user");
  if (!["owner", "client", "admin"].includes(role)) return fail(400, "invalid role", "user");
  // UNIQUE(name, picture) in the database
  if (users.some((u) => u.name === name && u.picture === picture && picture !== null)) {
    return fail(409, "User already exists", "user");
  }
  const created: MockUser = { id: Math.max(0, ...users.map((u) => u.id)) + 1, name, email: null, picture, role, password: null };
  users.push(created);
  return ok(toUserPublic(created));
}

/** GET /api/users/:id (self or admin) */
export async function getUser(token: string | undefined, userId: number): Promise<ApiResponse<UserPublic>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (user.role !== "admin" && String(user.id) !== String(userId)) return fail(403, "forbidden");
  const found = findUser(userId);
  if (!found) return fail(404, "User not found", "user");
  return ok(toUserPublic(found));
}

/** PATCH /api/users/:id (self or admin; only an admin can give the role "admin") */
export async function updateUser(
  token: string | undefined,
  userId: number,
  body: UpdateUserBody
): Promise<ApiResponse<UserPublic>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (user.role !== "admin" && String(user.id) !== String(userId)) return fail(403, "forbidden");

  const changes = (["name", "picture", "role"] as const).filter((key) => has(body, key));
  if (has(body, "role")) {
    if (!["owner", "client", "admin"].includes(String(body.role))) return fail(400, "invalid role", "user");
    if (body.role === "admin" && user.role !== "admin") return fail(403, "forbidden to set admin role");
  }
  if (changes.length === 0) return fail(400, "No fields to update", "user");
  const found = findUser(userId);
  if (!found) return fail(404, "User not found", "user");
  for (const key of changes) Object.assign(found, { [key]: body[key] });
  return ok(toUserPublic(found));
}

// ============================================================================
//  UPLOADS  (/api/uploads/...)
// ============================================================================

/** POST /api/uploads/image (owner or admin).
 *  The image is kept in the memory of the server (mockImages above) and shown by the route
 *  /api/mock-uploads/`<file name>` (the real backend saves it in public/uploads and returns
 *  "/uploads/`<file name>`"). File name built like the backend's: date + 8 random characters */
export async function uploadImage(
  token: string | undefined,
  file: File,
  purpose?: UploadPurpose,
  propertyId?: string
): Promise<ApiResponse<UploadData>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (user.role !== "owner" && user.role !== "admin") return fail(403, "insufficient role", "upload");
  if (!file) return fail(400, 'file is required (field name "file")', "upload");
  if (!file.type.startsWith("image/")) return fail(400, "Only image files are allowed", "upload");
  if (file.size > 10 * 1024 * 1024) return fail(400, "File too large", "upload");
  if (propertyId && !findProperty(propertyId)) {
    return fail(404, "Property not found for provided property_id", "upload");
  }

  const extension = (file.name.match(/\.[a-z0-9]+$/i)?.[0] ?? "").toLowerCase();
  const filename = `${Date.now()}-${Math.random().toString(16).slice(2, 10)}${extension}`;
  mockImages.set(filename, { type: file.type, bytes: await file.arrayBuffer() });

  // Memory limit: the oldest images are forgotten first (a Map keeps the order of addition)
  let total = 0;
  for (const image of mockImages.values()) total += image.bytes.byteLength;
  for (const [name, image] of mockImages) {
    if (total <= MOCK_IMAGES_MAX_SIZE) break;
    mockImages.delete(name);
    total -= image.bytes.byteLength;
  }

  return ok({
    url: `/api/mock-uploads/${filename}`,
    filename,
    size: file.size,
    mimetype: file.type,
    purpose: purpose ? purpose.toLowerCase() : null,
    ...(propertyId && { property_id: propertyId }),
    instructions: "Upload successful. Use the returned URL where appropriate.",
  });
}

/** DELETE /api/uploads/images (owner or admin): forgets the images "uploaded" in mock mode.
 *  (The mock doesn't remove them from the properties: the backend doesn't either) */
export async function deleteImages(
  token: string | undefined,
  body: DeleteImagesBody
): Promise<ApiResponse<DeleteImagesData>> {
  await wait();
  const user = authenticate(token);
  if (isError(user)) return user;
  if (user.role !== "owner" && user.role !== "admin") return fail(403, "insufficient role", "upload");

  const inputs = [...(body.filenames ?? []), ...(body.urls ?? []), body.filename, body.url];
  const names = [
    ...new Set(
      inputs
        .filter((item): item is string => typeof item === "string" && item !== "")
        .map((item) => (item.includes("/uploads/") ? item.split("/uploads/").pop()! : item.split("/").pop()!))
        .filter((name) => name && !name.includes(".."))
    ),
  ];
  if (names.length === 0) {
    return fail(400, "Provide filename(s) or url(s) to delete (filenames[], urls[], filename, url, or query params).");
  }
  const deleted = names.filter((name) => mockImages.delete(name));
  const notFound = names.filter((name) => !deleted.includes(name));
  return ok({
    ok: true,
    deleted,
    not_found: notFound,
    errors: [],
    results: names.map((filename) => ({ filename, status: deleted.includes(filename) ? "deleted" : "not_found" })),
  });
}
