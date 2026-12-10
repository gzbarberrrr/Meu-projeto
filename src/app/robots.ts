import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

/** Só as páginas públicas são indexadas; a app, a conta e o painel ficam de fora. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/auth/", "/hoje", "/comer", "/mexer", "/sentir", "/eu", "/pergunta", "/admin", "/pt-BR/hoje", "/pt-BR/comer", "/pt-BR/mexer", "/pt-BR/sentir", "/pt-BR/eu", "/pt-BR/pergunta", "/pt-BR/admin"],
    },
    sitemap: `${publicEnv.siteUrl}/sitemap.xml`,
  };
}
