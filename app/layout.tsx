import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeSynchronizer } from "@/components/theme-synchronizer";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Pennywise — Personal finance tools",
  description: "Simple tools to track spending, plan loan payments, and convert currencies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.variable}>
        <ThemeSynchronizer />
        {children}
      </body>
    </html>
  );
}
