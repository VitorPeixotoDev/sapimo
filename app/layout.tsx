import type { Metadata, Viewport } from "next";
import { geistMono, geistSans, writingFontVariables } from "@/app/fonts";
import { RegisterServiceWorker } from "@/components/pwa/register-service-worker";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

export const metadata: Metadata = {
  title: "SAPIMO",
  description: "Editor de texto focado em escritores.",
  applicationName: "SAPIMO",
  appleWebApp: {
    capable: true,
    title: "SAPIMO",
    statusBarStyle: "default",
  },
  icons: {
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
