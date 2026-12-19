/** Canonical site settings used for SEO (canonical URLs, sitemap, share images, structured data). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.preipostakes.com").replace(/\/$/, "");
export const SITE_NAME = "preIPOstakes";
export const SITE_TAGLINE = "Learn • Invest • Grow";
export const SITE_DESCRIPTION =
  "Track India's unlisted and pre-IPO companies: indicative share prices, company research, alerts, daily pre-IPO news, investor stories and video courses.";

export const abs = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/** Renders a JSON-LD <script>. Escapes "<" so content can't break out of the tag. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

/** Public support address shown on the site. */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@preipostakes.com";
