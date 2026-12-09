import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "WindowSeat — Offline Satellite Flight Map",
  description:
    "Enter your flight number to download an offline satellite map along your planned flight path and identify mountains, coastlines, and landmarks out your window with no internet.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "WindowSeat",
  },
};

export const viewport: Viewport = {
  themeColor: "#0EA5E9",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="font-sans bg-[#070D19] text-slate-100 antialiased selection:bg-sky-500/30 selection:text-sky-100">
        {children}
      </body>
    </html>
  );
}
