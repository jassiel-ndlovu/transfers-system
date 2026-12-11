import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";

// Wiremit uses Okta Neue, a paid font. Outfit is a close free match.
const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Wiremit transfers",
  description: "Send money in USD to your saved recipients",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${outfit.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-cream font-sans text-navy">{children}</body>
    </html>
  );
}
