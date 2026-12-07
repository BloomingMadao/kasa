import type { MetadataRoute } from "next";
import { AUTH_PAGES, PUBLIC_PAGES, SITE_URL } from "@/app/lib/site";

/**
 * /sitemap.xml: the list of the pages search engines may read (Next.js writes the XML).
 * Only the pages that open without account (see app/lib/site.ts): the others
 * (homepage, properties, favorites…) send a visitor to /login, so a search engine can't read them.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [...PUBLIC_PAGES, ...AUTH_PAGES].map((path) => ({ url: `${SITE_URL}${path}` }));
}
