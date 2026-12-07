import { NextResponse, type NextRequest } from "next/server"
// The pages without account, written once in app/lib/site.ts (also used by app/sitemap.ts):
// AUTH_PAGES: log in / sign up, only for visitors (a logged-in user is sent to /homepage)
// PUBLIC_PAGES: pages anyone can see, logged in or not (/about)
import { AUTH_PAGES, PUBLIC_PAGES } from "@/app/lib/site"

/**
 * Runs before every page (Next 16: proxy.ts replaces middleware.ts, at the root of the project).
 * It only checks that the "token" cookie exists: the backend checks the token itself
 * on every API call (and api.ts sends back to /login?expired=1 if it refuses it).
 *
 * @param request - the request of the page
 * @returns a redirect (to /login or /homepage), or next(): the page is shown
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl
  const token = request.cookies.get("token")?.value
  const isAuthPage = AUTH_PAGES.includes(pathname)
  const isPublic = isAuthPage || PUBLIC_PAGES.includes(pathname)

  // The backend refused the token (expired, or the database was reset):
  // api.ts sends the user here with ?expired=1 (see request() in app/lib/api.ts).
  // We delete the cookies and show the login page (instead of sending back to /homepage below)
  if (pathname === "/login" && searchParams.has("expired")) {
    const response = NextResponse.next()
    response.cookies.delete("token")
    response.cookies.delete("user")
    return response
  }

  // Not logged in on a page that needs an account → login page
  if (!token && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  // Already logged in on login/sign-up → home (not on /about: everyone can see it)
  if (token && isAuthPage) {
    return NextResponse.redirect(new URL("/homepage", request.url))
  }

  return NextResponse.next()
}

/** Pages where the proxy runs (matcher of Next.js) */
export const config = {
  // Excludes static files (images, favicon…) and the API
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
}
