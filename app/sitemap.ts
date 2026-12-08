import type { MetadataRoute } from "next";
import { business } from "./content";

const routes = [
  "",
  "/services",
  "/gallery",
  "/about",
  "/locations",
  "/faq",
  "/contact",
  "/policies",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: `${business.siteUrl}${route}`,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/services" || route === "/locations" ? 0.9 : 0.7,
  }));
}
