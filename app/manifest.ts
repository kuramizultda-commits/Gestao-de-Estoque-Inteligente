import type { MetadataRoute } from "next";

// RF04: instalável na tela inicial.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gestão de Estoque Inteligente",
    short_name: "Estoque",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#fafafa",
    theme_color: "#171717",
    icons: [
      { src: "/icons/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icone-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
