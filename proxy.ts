import { NextResponse, type NextRequest } from "next/server"

// Pages accessible without being logged in
const publicRoutes = ["/login", "/signin","/debug"]

/**
 * Runs before every page (Next 16: proxy.ts replaces middleware.ts, at the root of the project).
 * It only checks that the "token" cookie exists: the backend checks the token itself
 * on every API call (and api.ts sends back to /login?expired=1 if it refuses it).
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl
  const token = request.cookies.get("token")?.value
  const isPublic = publicRoutes.includes(pathname)

  // The backend refused the token (expired, or the database was reset):
  // api.ts sends the user here with ?expired=1 (see request() in app/lib/api.ts).
  // We delete the cookies and show the login page (instead of sending back to /homepage below)
  if (pathname === "/login" && searchParams.has("expired")) {
    const response = NextResponse.next()
    response.cookies.delete("token")
    response.cookies.delete("user")
    return response
  }

  // Not logged in on a protected page → login page
  if (!token && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url))
  }

  // Already logged in on login/sign-up → home
  if (token && isPublic) {
    return NextResponse.redirect(new URL("/homepage", request.url))
  }

  return NextResponse.next()
}

export const config = {
  // Excludes static files (images, favicon…) and the API
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
}
