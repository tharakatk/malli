import type { Metadata } from "next";
import { Inter, Noto_Sans_Sinhala } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const notoSinhala = Noto_Sans_Sinhala({
  variable: "--font-sinhala",
  subsets: ["sinhala"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Malli මල්ලි — your Kapruka shopping buddy",
  description:
    "Chat with Malli in English, Sinhala, or Tanglish and shop Sri Lanka's largest online store — gifts, virtual try-on, delivery anywhere in Sri Lanka, all the way to checkout.",
  openGraph: {
    title: "Malli මල්ලි — your Kapruka shopping buddy",
    description:
      "An AI shopping agent for Kapruka.com. Talk in English, සිංහල, or Tanglish; try clothes on virtually; checkout end-to-end.",
    type: "website",
    locale: "en_LK",
  },
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f4" },
    { media: "(prefers-color-scheme: dark)", color: "#121110" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${notoSinhala.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
