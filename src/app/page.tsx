"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import BookCover from "@/components/BookCover";
import { BarcodeNisIcon } from "@/components/icons/LibraryIcons";
import { DashboardSkeleton } from "@/components/LoadingStates";
import { useLibrary } from "@/lib/LibraryContext";
import {
  calculateFine,
  calculateOverdueDays,
  formatCurrency,
  formatDate,
} from "@/types/library";

export default function DashboardPage() {
  const { books, students, loans, settings, loading } = useLibrary();

  const totalBookCopies = books.reduce((sum, b) => sum + b.totalStock, 0);
  const availableCopies = books.reduce((sum, b) => sum + b.availableStock, 0);
  const activeLoans = loans.filter((l) => l.status === "dipinjam");
  const overdueLoans = activeLoans.filter(
    (l) => calculateOverdueDays(l.dueDate) > 0
  );
  const returnedCount = loans.filter((l) => l.status === "dikembalikan").length;

  const todayLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#1f1b16]/8 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs text-[#7b7266]">
            {settings.libraryName} · {settings.schoolName} · {todayLabel}
          </p>
          <h1 className="mt-1 text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#1f1b16]">
            Ringkasan perpustakaan
          </h1>
          <p className="mt-1 text-sm text-[#5e554a]">
            Pantau stok koleksi, anggota aktif, dan sirkulasi peminjaman harian
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/buku"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-4 text-sm font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
          >
            <Plus className="h-4 w-4 text-[#5e554a]" />
            Tambah buku
          </Link>
          <Link
            href="/sirkulasi"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b]"
          >
            <BarcodeNisIcon className="h-4 w-4" />
            Scan barcode NIS
          </Link>
        </div>
      </div>

      {/* Numbers-Only KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card rounded-xl p-5">
          <p className="text-[13px] text-[#5e554a]">Judul buku</p>
          <p className="tabular mt-3 text-[32px] font-medium leading-none text-[#1f1b16]">
            {books.length}
          </p>
          <p className="tabular mt-2 text-xs text-[#7b7266]">
            {availableCopies} dari {totalBookCopies} eksemplar tersedia
          </p>
        </div>

        <div className="surface-card rounded-xl p-5">
          <p className="text-[13px] text-[#5e554a]">Siswa terdaftar</p>
          <p className="tabular mt-3 text-[32px] font-medium leading-none text-[#1f1b16]">
            {students.length}
          </p>
          <p className="mt-2 text-xs text-[#7b7266]">
            Teridentifikasi lewat NIS
          </p>
        </div>

        <div className="surface-card rounded-xl p-5">
          <p className="text-[13px] text-[#5e554a]">Sedang dipinjam</p>
          <p className="tabular mt-3 text-[32px] font-medium leading-none text-[#1f1b16]">
            {activeLoans.length}
          </p>
          <p className="tabular mt-2 text-xs text-[#7b7266]">
            {returnedCount} transaksi selesai dikembalikan
          </p>
        </div>

        <div className="surface-card rounded-xl p-5">
          <p className="text-[13px] text-[#5e554a]">Terlambat kembali</p>
          <p
            className={`tabular mt-3 text-[32px] font-medium leading-none ${
              overdueLoans.length > 0 ? "text-[#b91c1c]" : "text-[#1f1b16]"
            }`}
          >
            {overdueLoans.length}
          </p>
          <p className="mt-2 text-xs text-[#7b7266]">
            {overdueLoans.length > 0
              ? "Melewati batas jatuh tempo"
              : "Semua pinjaman tepat waktu"}
          </p>
        </div>
      </div>

      {/* Main Asymmetric Grid (2/3 Circulation + 1/3 Book Collection) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Active Loans */}
        <section className="surface-card rounded-xl p-6 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#1f1b16]/8 pb-4">
            <div>
              <h2 className="text-base font-medium text-[#1f1b16]">
                Peminjaman aktif
              </h2>
              <p className="mt-0.5 text-xs text-[#7b7266]">
                Buku yang saat ini berada di tangan siswa
              </p>
            </div>
            <Link
              href="/sirkulasi"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0f5c4d] transition-colors duration-150 hover:text-[#0b473b]"
            >
              Buka sirkulasi
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {activeLoans.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#7b7266]">
              Belum ada peminjaman aktif saat ini
            </div>
          ) : (
            <div className="divide-y divide-[#1f1b16]/8">
              {activeLoans.slice(0, 6).map((loan) => {
                const overdueDays = calculateOverdueDays(loan.dueDate);
                const fine = calculateFine(loan.dueDate, null, settings.finePerDay);
                return (
                  <div
                    key={loan.id}
                    className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#1f1b16]">
                        {loan.bookTitle}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#5e554a]">
                        <span>{loan.studentName}</span>
                        <span className="text-[#7b7266]">·</span>
                        <span>{loan.studentClass}</span>
                        <span className="catalog-tag">{loan.studentNis}</span>
                      </div>
                    </div>

                    <div className="shrink-0 text-left sm:text-right">
                      {overdueDays > 0 ? (
                        <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#b91c1c]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#b91c1c]" />
                          <span className="tabular">
                            Terlambat {overdueDays} hari · {formatCurrency(fine)}
                          </span>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 text-xs text-[#5e554a]">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#15803d]" />
                          <span className="tabular">
                            Jatuh tempo {formatDate(loan.dueDate)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Book Collection Preview with Book Spine Accents */}
        <section className="surface-card rounded-xl p-6">
          <div className="flex items-center justify-between border-b border-[#1f1b16]/8 pb-4">
            <div>
              <h2 className="text-base font-medium text-[#1f1b16]">
                Katalog koleksi
              </h2>
              <p className="mt-0.5 text-xs text-[#7b7266]">
                Ketersediaan stok per rak
              </p>
            </div>
            <Link
              href="/buku"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0f5c4d] transition-colors duration-150 hover:text-[#0b473b]"
            >
              Semua
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-[#1f1b16]/8">
            {books.slice(0, 6).map((book) => (
              <div
                key={book.id}
                className="flex items-center gap-3 py-3"
              >
                <BookCover
                  title={book.title}
                  coverImage={book.coverImage}
                  coverColor={book.coverColor}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#1f1b16]">
                    {book.title}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-[#7b7266]">
                    <span className="truncate">{book.author}</span>
                    <span className="catalog-tag">{book.shelfCode}</span>
                  </div>
                </div>
                <span
                  className={`tabular shrink-0 font-mono text-xs font-medium ${
                    book.availableStock > 0
                      ? "text-[#1f1b16]"
                      : "text-[#b91c1c]"
                  }`}
                >
                  {book.availableStock}/{book.totalStock}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
