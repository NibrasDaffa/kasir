import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SEMBOX - Sistem Manajemen Inventaris",
  description: "Aplikasi manajemen stok toko",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}