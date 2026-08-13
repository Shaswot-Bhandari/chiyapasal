import type { Metadata, Viewport } from "next";
import { Yatra_One, Noto_Sans_Devanagari, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const yatraOne = Yatra_One({
  weight: "400",
  subsets: ["devanagari"],
  variable: "--font-yatra-one",
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-noto-sans-devanagari",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://chiyapasal.com"),
  title: "Chiya Pasal | Immersive Lofi & Ambient Tea Shop",
  description: "Experience the cozy, atmospheric vibe of a Nepali tea shop. Switch between Morning, Rain, and Night scenes with integrated lofi music, ambient sounds, and Nepali cultural touches.",
  openGraph: {
    title: "Chiya Pasal | Immersive Lofi & Ambient Tea Shop",
    description: "Experience the cozy, atmospheric vibe of a Nepali tea shop. Switch between Morning, Rain, and Night scenes with integrated lofi music, ambient sounds, and Nepali cultural touches.",
    url: "https://chiyapasal.com",
    siteName: "Chiya Pasal",
    images: [
      {
        url: "/scenes/chiya-morning.webp",
        width: 1200,
        height: 630,
        alt: "Chiya Pasal Morning Scene",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Chiya Pasal | Immersive Lofi & Ambient Tea Shop",
    description: "Experience the cozy, atmospheric vibe of a Nepali tea shop. Switch between Morning, Rain, and Night scenes with integrated lofi music, ambient sounds, and Nepali cultural touches.",
    images: ["/scenes/chiya-morning.webp"],
  },
};

export const viewport: Viewport = {
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", inter.variable)}>
      <head>
        {/* Preload all scene images for instant transitions */}
        <link rel="preload" href="/scenes/chiya-morning.webp" as="image" />
        <link rel="preload" href="/scenes/chiya-morning-mobile.webp" as="image" />
        <link rel="preload" href="/scenes/chiya-night.webp" as="image" />
        <link rel="preload" href="/scenes/chiya-night-mobile.webp" as="image" />
        <link rel="preload" href="/scenes/chiya-rain.webp" as="image" />
        <link rel="preload" href="/scenes/chiya-rain-mobile.webp" as="image" />
      </head>
      <body
        className={`${yatraOne.variable} ${notoSansDevanagari.variable} antialiased`}
      >
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
