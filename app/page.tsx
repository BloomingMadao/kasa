import { redirect } from "next/navigation";

/**
 * "/" has no page of its own: the home page of Kasa is /homepage.
 * A visitor never gets here: proxy.ts sends them to /login first.
 * So this only runs for a logged-in user: straight to /homepage (one redirection, not two).
 */
export default function Home() {
  redirect("/homepage");
}