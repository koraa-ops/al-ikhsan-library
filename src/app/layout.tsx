import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/lib/AuthContext";
import AuthGate from "@/components/AuthGate";
import { LibraryProvider } from "@/lib/LibraryContext";
import AppShell from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Lentera Ilmu — Perpustakaan Digital MTs Al Ikhsan Beji",
  description:
    "Platform perpustakaan digital Lentera Ilmu milik MTs Al Ikhsan Beji untuk manajemen buku, OPAC siswa, dan sirkulasi barcode NIS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased">
        <AuthProvider>
          <AuthGate>
            <LibraryProvider>
              <AppShell>{children}</AppShell>
            </LibraryProvider>
          </AuthGate>
        </AuthProvider>
      </body>
    </html>
  );
}
