import type { MetadataRoute } from "next";

const site = process.env.NEXT_PUBLIC_APP_URL || "https://zaikosystem.vercel.app";

// Só a produção aparece em buscadores; prévias e testes ficam fora.
// Links de cotação (têm token) e telas internas nunca são indexados.
export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV !== "production") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: ["/$", "/login"], disallow: ["/cotacao/", "/auth/", "/suporte", "/demo"] },
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
