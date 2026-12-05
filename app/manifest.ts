import type { MetadataRoute } from "next";

// RF04: instalável na tela inicial.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Zaiko System",
    short_name: "Zaiko System",
    description: "Controle de estoque e compras. Zaiko System by KuraMizu.",
    id: "/",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#f8f8f5",
    theme_color: "#0a102b",
    icons: [
      { src: "/icons/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icone-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icone-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
