import type { MetadataRoute } from "next";
import { SITE_URL } from "@/app/lib/site";

/**
 * /robots.txt: what search engines may visit, and where the sitemap is.
 * The pages that need an account are NOT disallowed here: they already send a visitor
 * to /login, and Lighthouse ("Page is blocked from indexing") would count a page
 * disallowed here as an SEO error, even when you test it logged in.
 * /debug: the sandbox page to try the components, not a page of the site.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/debug" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
