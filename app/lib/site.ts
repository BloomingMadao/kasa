/**
 * ============================================================================
 *  SITE: its address and the pages anyone can open
 * ============================================================================
 *  Used by proxy.ts (who can open which page), app/sitemap.ts and app/robots.ts.
 *  Server only (process.env): don't import it in a "use client" component.
 * ============================================================================
 */

/**
 * Address of the site, without the final "/" (links of the sitemap and of robots.txt):
 *   1. SITE_URL in .env.local (or in the settings of the host),
 *   2. else on Vercel: the production address it gives (VERCEL_PROJECT_PRODUCTION_URL,
 *      e.g. "kasa.vercel.app", without "https://"),
 *   3. else the local address.
 */
export const SITE_URL = (
  process.env.SITE_URL?.trim() ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000")
).replace(/\/+$/, "");

/** Pages anyone can see, logged in or not (proxy.ts lets them through). */
export const PUBLIC_PAGES = ["/about"];

/** Log in / sign up: also without account, but only for visitors
 *  (proxy.ts sends a logged-in user to /homepage). */
export const AUTH_PAGES = ["/login", "/signin"];
