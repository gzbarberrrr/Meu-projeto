import { localePrefix } from "@/i18n/locales";
import { routing } from "@/i18n/routing";
import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

/** Só as páginas públicas são indexadas; a app, a conta e o painel ficam de fora. */
const APP_PATHS = ["/hoje", "/comer", "/mexer", "/sentir", "/eu", "/pergunta", "/admin"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/auth/", ...routing.locales.flatMap((l) => APP_PATHS.map((path) => `${localePrefix(l)}${path}`))],
    },
    sitemap: `${publicEnv.siteUrl}/sitemap.xml`,
  };
}
