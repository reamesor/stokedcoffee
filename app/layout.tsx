import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
 title: "STOKED COFFEE — Good coffee. No fixed address.",
 description: "A coffee pop-up for good days. Explore everyday favourites, meet the Midnight Campfire Latte, and catch the next Stoked Coffee pour.",
 icons: {
  icon: [
   { url: "/stoked-icon.svg", type: "image/svg+xml", sizes: "any" },
   { url: "/stoked-icon-96.png", type: "image/png", sizes: "96x96" }
  ],
  shortcut: "/stoked-icon.svg",
  apple: { url: "/stoked-apple-icon.png", sizes: "180x180", type: "image/png" }
 }
};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {return <html lang="en"><body>{children}</body></html>}

