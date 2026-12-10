import { routing } from "@/i18n/routing";
import { localePrefix } from "@/i18n/locales";
import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

const PAGES = ["", "/privacidade", "/termos", "/instalar"];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = publicEnv.siteUrl;
  return PAGES.map((path) => ({
    url: `${base}${path}`,
    alternates: { languages: Object.fromEntries(routing.locales.map((l) => [l, `${base}${localePrefix(l)}${path}`])) },
  }));
}
