import type { MetadataRoute } from "next";
import { dirFor } from "@/lib/i18n";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";

/**
 * Makes the site installable to a phone's home screen, so the priest opens it
 * like an app instead of hunting for a bookmark.
 *
 * There is deliberately no service worker. A worker is what would make the app
 * work offline, and it does that by keeping copies of pages — and these pages
 * hold members' names and phone numbers. Nothing here should be cached on a
 * device the parish does not control, so installing gives a shortcut and a
 * full-screen window, not an offline copy of the roster.
 */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const [locale, dict] = await Promise.all([getRequestLocale(), getRequestDictionary()]);
  return {
    name: dict.app.name,
    short_name: dict.app.name,
    description: dict.app.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    lang: locale,
    dir: dirFor(locale),
    background_color: "#f4f7f6",
    theme_color: "#123f3a",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
