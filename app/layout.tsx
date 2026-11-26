import type { Metadata, Viewport } from "next";
import { geistMono, geistSans, writingFontVariables } from "@/app/fonts";
import { RegisterServiceWorker } from "@/components/pwa/register-service-worker";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SITE_ORIGIN } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: "Sapimo",
  description: "Editor de texto focado em escritores.",
  applicationName: "Sapimo",
  appleWebApp: {
    capable: true,
    title: "Sapimo",
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: "/icon_bg_phone.png", type: "image/png", sizes: "320x320" }],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} ${writingFontVariables} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <RegisterServiceWorker />
        <TooltipProvider delay={200}>{children}</TooltipProvider>
      </body>
    </html>
  );
}
