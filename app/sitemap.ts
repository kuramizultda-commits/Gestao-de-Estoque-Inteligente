import type { MetadataRoute } from "next";

const site = process.env.NEXT_PUBLIC_APP_URL || "https://zaikosystem.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${site}/login`, changeFrequency: "monthly", priority: 1 }];
}
