import type { Metadata, Viewport } from "next";
import { Figtree, Sora } from "next/font/google";
import { Toaster } from "sonner";
import { RegistrarServiceWorker } from "@/components/registrar-sw";
import "./globals.css";

const sora = Sora({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--fonte-sora" });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--fonte-figtree" });

const descricao =
  "Zaiko System by KuraMizu: controle de estoque e compras para padarias, restaurantes e cafeterias. " +
  "Alertas de estoque mínimo, cotação com fornecedores por link ou WhatsApp e acompanhamento de gastos, no celular.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://zaikosystem.vercel.app"),
  title: { default: "Zaiko System · Controle de estoque e compras", template: "%s · Zaiko System" },
  description: descricao,
  applicationName: "Zaiko System",
  keywords: ["Zaiko System", "zaikosystem", "KuraMizu", "controle de estoque", "gestão de estoque", "estoque para padaria", "estoque para restaurante", "cotação de fornecedores"],
  authors: [{ name: "KuraMizu" }],
  icons: { apple: "/icons/icone-192.png" },
  appleWebApp: { title: "Zaiko System", statusBarStyle: "black-translucent" },
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Zaiko System",
    title: "Zaiko System · Controle de estoque e compras",
    description: descricao,
    images: [{ url: "/icons/icone-512.png", width: 512, height: 512, alt: "Zaiko System" }],
  },
};

export const viewport: Viewport = { themeColor: "#0a102b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${sora.variable} ${figtree.variable}`}>
      <body className="min-h-dvh bg-mist-50 font-sans text-mist-900 antialiased">
        {children}
        <RegistrarServiceWorker />
        <Toaster
          position="top-center"
          toastOptions={{
            classNames: {
              toast: "!rounded-2xl !border-mist-200 !font-sans !shadow-elevada",
              title: "!text-[0.95rem] !text-deep-950",
              description: "!text-mist-600",
            },
          }}
        />
      </body>
    </html>
  );
}
