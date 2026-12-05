import type { MetadataRoute } from "next";

// RF04: instalável na tela inicial.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SL System",
    short_name: "SL System",
    description: "Estoque e compras. SL System by KuraMizu.",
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
