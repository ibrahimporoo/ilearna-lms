import type { MetadataRoute } from "next";
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ilearna-lms.vercel.app";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/#catalog", "/#tracks", "/#live", "/#instructors", "/#blogs", "/#community", "/#about"].map((p, i) => ({ url: `${SITE}${p || "/"}`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: i === 0 ? 1 : 0.8 }));
}
