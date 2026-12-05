import type { Metadata, Viewport } from "next";
import { Figtree, Sora } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const sora = Sora({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--fonte-sora" });
const figtree = Figtree({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--fonte-figtree" });

export const metadata: Metadata = {
  title: { default: "SL System", template: "%s · SL System" },
  description: "Estoque e compras para padarias, restaurantes e cafeterias. SL System by KuraMizu.",
  applicationName: "SL System",
  icons: { apple: "/icons/icone-192.png" },
  appleWebApp: { title: "SL System", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = { themeColor: "#0a102b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${sora.variable} ${figtree.variable}`}>
      <body className="min-h-dvh bg-mist-50 font-sans text-mist-900 antialiased">
        {children}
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
