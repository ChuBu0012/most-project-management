import type { Metadata, Viewport } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { Providers } from "@/components/providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "Project Catalog",
  description: "Personal Project Catalog & Context Hub",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Catalog",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfafb" },
    { media: "(prefers-color-scheme: dark)", color: "#1a121a" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${inter.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body className="min-h-screen antialiased selection:bg-pink-400/25">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
