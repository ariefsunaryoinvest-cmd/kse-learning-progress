import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const font = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "KSE Learning Progress",
  description: "Monitoring Progress, Growing Potential",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#EEE8F2" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={font.variable}>
      <body className="bg-background font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
