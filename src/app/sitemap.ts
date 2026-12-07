import type { MetadataRoute } from "next";
import { SERVICES_DATA, JOURNAL_ARTICLES } from "@/lib/clinic-data";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://fenandentalclinic.com";
  const staticRoutes = [
    "",
    "/about",
    "/services",
    "/smile-gallery",
    "/patient-guide",
    "/journal",
    "/contact",
    "/book",
    "/privacy",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));

  const serviceRoutes = SERVICES_DATA.map((s) => ({
    url: `${base}/services/${s.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.85,
  }));

  const journalRoutes = JOURNAL_ARTICLES.map((a) => ({
    url: `${base}/journal/${a.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...serviceRoutes, ...journalRoutes];
}
