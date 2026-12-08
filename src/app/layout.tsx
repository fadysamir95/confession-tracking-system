import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import { connection } from "next/server";
import { headers } from "next/headers";
import { AppPreloader } from "@/components/ui/app-preloader";
import { PRELOADER_GUARD_SCRIPT } from "@/lib/preloader";
import { RECENT_CARD_GUARD_SCRIPT } from "@/lib/recent-card";
import { dirFor } from "@/lib/i18n";
import { getRequestDictionary, getRequestLocale } from "@/lib/i18n-server";
import "./globals.css";

/**
 * The Arabic typeface, bundled with the app.
 *
 * `next/font` downloads the files at build time and serves them from this
 * site, so no visitor's browser ever contacts Google, and the text does not
 * depend on which fonts a particular phone or laptop happens to have. The
 * previous stack named system faces only, so the Arabic looked different — and
 * usually plainer — on every machine.
 *
 * IBM Plex Sans Arabic was chosen for even stroke weight and open letterforms
 * at small sizes, which suits a dense roster, and its Latin glyphs match, so the
 * digits and English names the interface keeps in Latin do not look borrowed.
 * Changing the face later is this one declaration plus the name in `base.css`.
 */
const arabicFont = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-arabic-web",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets the page run under a notch and home bar when installed; the CSS pads
  // fixed elements with the safe-area insets so nothing hides behind them.
  viewportFit: "cover",
  themeColor: "#123f3a",
};

/**
 * Titles are generated per request rather than exported statically, because the
 * product name itself is translated. A static `metadata` export cannot await the
 * locale and would put an English product name on every Arabic page.
 */
export async function generateMetadata(): Promise<Metadata> {
  const dict = await getRequestDictionary();
  return {
    title: {
      default: dict.app.name,
      template: dict.app.titleTemplate,
    },
    description: dict.app.description,
    robots: { index: false, follow: false },
    appleWebApp: { capable: true, title: dict.app.name, statusBarStyle: "default" },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // The request-scoped CSP nonce requires dynamic rendering on every page.
  await connection();
  // Injected by src/proxy.ts. Next.js applies the nonce to its own scripts from
  // the request CSP header, but the preloader guard is ours and has to carry it
  // explicitly or `script-src 'strict-dynamic'` will refuse to run it.
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const locale = await getRequestLocale();
  const dict = await getRequestDictionary();

  return (
    // The guard script sets a data attribute on <html> before hydration, which
    // React would otherwise report as a mismatch.
    <html
      lang={locale}
      dir={dirFor(locale)}
      className={arabicFont.variable}
      suppressHydrationWarning
    >
      <body>
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: PRELOADER_GUARD_SCRIPT }} />
        {/* The same arrangement for the recently-recorded card: read the key and
            set an attribute before the card is parsed, so a dismissal is in force
            on the first paint rather than after a frame of it. It is not next to
            the preloader guard for any reason other than both being the earliest
            synchronous script in the document; neither depends on the other. */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: RECENT_CARD_GUARD_SCRIPT }} />
        <AppPreloader label={dict.common.loading} />
        {children}
      </body>
    </html>
  );
}
