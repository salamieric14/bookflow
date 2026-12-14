import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BookFlow — Full-Stack Service Booking & Commerce Platform",
  description:
    "Conflict-free service booking storefront and admin operations dashboard with server-side price verification, rate limiting, and live slot availability. Built by Eric.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f5f5f7] text-[#1d1d1f] dark:bg-[#0b0d12] dark:text-white">
        {children}
      </body>
    </html>
  );
}
