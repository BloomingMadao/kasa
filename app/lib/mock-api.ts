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
  LoginBody,
  Property,
  PropertyDetail,
  RegisterBody,
  Role,
  UpdateUserBody,
  UploadData,
  UploadPurpose,
} from "./types";
import { errorMessage, type ErrorContext } from "./utils";
import { MOCK_DELAY_MS, properties, users, type MockProperty, type MockUser } from "./mock-data";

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

/** "Studio lumineux à Lyon" → "studio-lumineux-a-lyon", unique (-2, -3... if needed) */
function uniqueSlug(title: string): string {
  const base =
    String(title)
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/-{2,}/g, "-") || "property";
  let slug = base;
  for (let n = 2; properties.some((p) => p.slug === slug); n++) slug = `${base}-${n}`;
  return slug;
}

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

// ============================================================================
//  USERS  (/api/users/...)
// ============================================================================

/** GET /api/users/:id (the account itself, or an admin). Like the backend: no email in the answer.
 *  In mock mode too, an account can disappear: the accounts created with /signin are lost
 *  when the server restarts, while their token (cookie) stays valid */
export async function getUser(token: string | undefined, userId: number): Promise<ApiResponse<AuthUser>> {
  await wait();
  const caller = authenticate(token);
  if (isError(caller)) return caller;
  if (caller.role !== "admin" && caller.id !== Number(userId)) return fail(403, "forbidden", "profile");
  const user = findUser(userId);
  if (!user) return fail(404, "User not found", "profile");
  const { id, name, picture, role } = user;
  return ok({ id, name, picture, role });
}

/** PATCH /api/users/:id (the account itself, or an admin).
 *  Like the backend: only name and picture here (the role is not used by the site),
 *  and the answer has no email ({ id, name, picture, role }) */
export async function updateUser(
  token: string | undefined,
  userId: number,
  body: UpdateUserBody
): Promise<ApiResponse<AuthUser>> {
  await wait();
  const caller = authenticate(token);
  if (isError(caller)) return caller;
  if (caller.role !== "admin" && caller.id !== Number(userId)) return fail(403, "forbidden", "profile");

  const changes = Object.fromEntries(
    Object.entries(body).filter(([key]) => key === "name" || key === "picture")
  ) as UpdateUserBody;
  if (Object.keys(changes).length === 0) return fail(400, "No fields to update", "profile");

  const user = findUser(userId);
  if (!user) return fail(404, "User not found", "profile");
  if (changes.name !== undefined) user.name = changes.name;
  if (changes.picture !== undefined) user.picture = changes.picture;

  const { id, name, picture, role } = user;
  return ok({ id, name, picture, role });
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
