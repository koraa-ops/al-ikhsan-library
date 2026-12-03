"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ExternalLink,
  LogOut,
  Menu,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import BrandMark from "@/components/BrandMark";
import { RouteProgressBar } from "@/components/LoadingStates";
import {
  BarcodeNisIcon,
  BookshelfStackIcon,
  DashboardLibraryIcon,
  StudentCardIcon,
} from "@/components/icons/LibraryIcons";
import { useAuth } from "@/lib/AuthContext";
import { useLibrary } from "@/lib/LibraryContext";

const NAV_ITEMS = [
  { href: "/", label: "Ringkasan", icon: DashboardLibraryIcon },
  { href: "/sirkulasi", label: "Sirkulasi & NIS", icon: BarcodeNisIcon },
  { href: "/buku", label: "Katalog buku", icon: BookshelfStackIcon },
  { href: "/siswa", label: "Data siswa", icon: StudentCardIcon },
  { href: "/laporan", label: "Laporan", icon: BarChart3 },
  { href: "/pengaturan", label: "Pengaturan", icon: SlidersHorizontal },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { mode, settings, resetDemoData } = useLibrary();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [firebaseModalOpen, setFirebaseModalOpen] = useState(false);

  // Public OPAC route renders its own clean header without the staff sidebar
  if (pathname.startsWith("/katalog")) {
    return (
      <>
        <RouteProgressBar />
        {children}
      </>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#f7f5f0] text-[#1f1b16]">
      <RouteProgressBar />
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#1f1b16]/10 bg-[#f1eee7] lg:flex print:hidden">
        <div className="flex h-16 items-center gap-3 border-b border-[#1f1b16]/8 px-4">
          <BrandMark logoUrl={settings.schoolLogo} size="md" />
          <div className="min-w-0">
            <p className="truncate text-[15px] font-medium leading-tight text-[#1f1b16]">
              {settings.libraryName}
            </p>
            <p className="truncate text-xs leading-tight text-[#7b7266]">
              {settings.schoolName}
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4">
          <p className="mb-2 px-3 text-xs font-normal text-[#7b7266]">
            Menu utama
          </p>
          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors duration-150 ${
                    active
                      ? "bg-[#fdfcf9] font-medium text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)] ring-1 ring-[#1f1b16]/8"
                      : "font-normal text-[#5e554a] hover:bg-[#ebe7de] hover:text-[#1f1b16]"
                  }`}
                >
                  <span className="flex w-[18px] shrink-0 items-center justify-center">
                    <Icon
                      className={`h-[18px] w-[18px] ${
                        active ? "text-[#0f5c4d]" : "text-[#7b7266]"
                      }`}
                    />
                  </span>
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="mt-6 border-t border-[#1f1b16]/8 pt-4">
            <Link
              href="/katalog"
              className="flex h-9 items-center justify-between rounded-lg px-3 text-xs font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
            >
              <span>Katalog OPAC siswa</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#7b7266]" />
            </Link>
          </div>
        </nav>

        <div className="border-t border-[#1f1b16]/8 p-3">
          <button
            type="button"
            onClick={() => setFirebaseModalOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left transition-colors duration-150 hover:bg-[#ebe7de]"
          >
            <span
              className={`h-2 w-2 shrink-0 rounded-full ${
                mode === "firebase" ? "bg-[#15803d]" : "bg-[#a16207]"
              }`}
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-[#1f1b16]">
                {mode === "firebase" ? "Firebase realtime" : "Mode demo lokal"}
              </p>
              <p className="truncate text-xs text-[#7b7266]">
                {mode === "firebase" ? "Terhubung ke Firestore" : "Info koneksi cloud"}
              </p>
            </div>
          </button>

          {mode === "demo" && (
            <button
              type="button"
              onClick={() => {
                if (
                  window.confirm(
                    "Kembalikan semua data buku, siswa, dan transaksi demo ke kondisi awal?"
                  )
                ) {
                  resetDemoData();
                }
              }}
              className="mt-1 flex h-8 w-full items-center gap-2 rounded-lg px-3 text-xs font-normal text-[#7b7266] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset data demo
            </button>
          )}

          {user && (
            <div className="mt-2 flex items-center justify-between border-t border-[#1f1b16]/8 pt-2.5 px-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-[#1f1b16]">
                  {user.displayName}
                </p>
                <p className="truncate text-xs text-[#7b7266]">
                  {user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void logout()}
                title="Keluar"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#7b7266] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#b91c1c]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Header + Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#1f1b16]/10 bg-[#f1eee7] px-4 lg:hidden print:hidden">
          <div className="flex items-center gap-2.5">
            <BrandMark logoUrl={settings.schoolLogo} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium leading-tight text-[#1f1b16]">
                {settings.libraryName}
              </p>
              <p className="truncate text-xs leading-tight text-[#7b7266]">
                {settings.schoolName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Buka menu navigasi"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </header>

        {mobileMenuOpen && (
          <div className="border-b border-[#1f1b16]/10 bg-[#f1eee7] px-3 py-3 lg:hidden print:hidden">
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm ${
                      active
                        ? "bg-[#fdfcf9] font-medium text-[#1f1b16] ring-1 ring-[#1f1b16]/8"
                        : "text-[#5e554a] hover:bg-[#ebe7de]"
                    }`}
                  >
                    <Icon
                      className={`h-[18px] w-[18px] ${
                        active ? "text-[#0f5c4d]" : "text-[#7b7266]"
                      }`}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>

      {/* Firebase Setup Info Modal */}
      {firebaseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1b16]/45 p-4 print:hidden">
          <div className="w-full max-w-lg rounded-2xl border border-[#1f1b16]/12 bg-[#fdfcf9] p-6 shadow-[0_8px_24px_rgba(31,27,22,0.12)]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium text-[#1f1b16]">
                Status penyimpanan data
              </h3>
              <button
                type="button"
                onClick={() => setFirebaseModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7b7266] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {mode === "firebase" ? (
              <div className="mt-4 rounded-xl border border-[#15803d]/20 bg-[#15803d]/5 p-4 text-sm text-[#1f1b16]">
                Aplikasi terhubung realtime ke Cloud Firestore. Semua perubahan
                katalog buku, siswa, dan transaksi langsung tersinkronisasi.
              </div>
            ) : (
              <div className="mt-4 space-y-3 text-sm text-[#5e554a]">
                <p>
                  Aplikasi saat ini berjalan dalam mode demo lokal
                  (localStorage) sehingga semua fitur dapat langsung diuji tanpa
                  konfigurasi awal.
                </p>
                <div className="rounded-xl bg-[#1f1b16] p-4 font-mono text-xs leading-relaxed text-[#f1eee7]">
                  <p className="text-[#99d5c9]">
                    # Salin .env.example menjadi .env.local
                  </p>
                  <p className="mt-1">NEXT_PUBLIC_FIREBASE_API_KEY=...</p>
                  <p>NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...</p>
                  <p>NEXT_PUBLIC_FIREBASE_PROJECT_ID=...</p>
                  <p>NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...</p>
                  <p>NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...</p>
                  <p>NEXT_PUBLIC_FIREBASE_APP_ID=...</p>
                </div>
                <p className="text-xs text-[#7b7266]">
                  Setelah mengisi <code>.env.local</code> dan memulai ulang
                  server, aplikasi otomatis beralih ke Firebase Firestore.
                </p>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setFirebaseModalOpen(false)}
                className="h-9 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
