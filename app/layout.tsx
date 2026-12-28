// app/layout.tsx — the root layout for the driver app.
import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { LangRoot } from "@/lib/lang";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope", display: "swap" });

export const metadata: Metadata = {
  title: "Bakhaar Driver",
  description: "The driver app of Bakhaar.",
  // Only drivers need it: never in Google.
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Bakhaar Driver", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0E3B2A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="so" className={manrope.variable}>
      <body className="font-sans">
        {/* A phone screen. On anything wider it stays as wide as a phone. */}
        <div className="relative mx-auto min-h-[100dvh] w-full max-w-[480px]"><LangRoot>{children}</LangRoot></div>
      </body>
    </html>
  );
}
