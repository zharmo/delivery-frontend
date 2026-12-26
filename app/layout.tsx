// app/layout.tsx — the root layout for the driver app.
import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";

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
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={manrope.variable}>
      <body className="font-sans">
        {/* One column, as on a phone, also on a bigger screen. */}
        <div className="relative mx-auto min-h-screen w-full max-w-[560px] bg-white">{children}</div>
      </body>
    </html>
  );
}
