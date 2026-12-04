import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Gestão de Estoque", template: "%s · Gestão de Estoque" },
  description: "Estoque e compras para padarias, restaurantes e cafeterias.",
  icons: { apple: "/icons/icone-192.png" },
};

export const viewport: Viewport = { themeColor: "#171717" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh bg-neutral-50 text-neutral-900 antialiased">{children}</body>
    </html>
  );
}
