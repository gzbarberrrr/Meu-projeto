import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";

const PAGES = ["", "/privacidade", "/termos", "/instalar"];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = publicEnv.siteUrl;
  return PAGES.map((path) => ({
    url: `${base}${path}`,
    alternates: { languages: { "pt-PT": `${base}${path}`, "pt-BR": `${base}/pt-BR${path}` } },
  }));
}
