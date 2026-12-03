"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search } from "lucide-react";
import BookCover from "@/components/BookCover";
import BrandMark from "@/components/BrandMark";
import { CatalogGridSkeleton } from "@/components/LoadingStates";
import { useLibrary } from "@/lib/LibraryContext";
import { BOOK_CATEGORIES } from "@/types/library";

export default function KatalogOpacPage() {
  const { books, settings, loading } = useLibrary();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("Semua");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      if (category !== "Semua" && b.category !== category) return false;
      if (onlyAvailable && b.availableStock <= 0) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.shelfCode.toLowerCase().includes(q) ||
        b.publisher.toLowerCase().includes(q)
      );
    });
  }, [books, query, category, onlyAvailable]);

  const availableTitles = books.filter((b) => b.availableStock > 0).length;

  return (
    <div className="min-h-screen bg-[#f7f5f0] text-[#1f1b16]">
      {/* Quiet OPAC Header */}
      <header className="sticky top-0 z-20 border-b border-[#1f1b16]/10 bg-[#f1eee7]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-3">
            <BrandMark logoUrl={settings.schoolLogo} size="md" />
            <div>
              <p className="text-sm font-medium leading-tight text-[#1f1b16]">
                {settings.libraryName} · {settings.schoolName}
              </p>
              <p className="text-xs text-[#7b7266]">
                Katalog pencarian buku siswa (OPAC)
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3 text-xs font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Portal petugas
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#1f1b16]">
              Cari buku di perpustakaan
            </h1>
            <p className="mt-1 text-sm text-[#5e554a]">
              Cek ketersediaan buku dan lokasi rak sebelum meminjam di meja
              petugas
            </p>
          </div>
          <p className="tabular text-xs text-[#7b7266]">
            {availableTitles} dari {books.length} judul tersedia saat ini
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="surface-card flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7b7266]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul buku, penulis, penerbit, atau kode rak"
              className="h-10 w-full rounded-lg border border-[#1f1b16]/12 bg-[#f7f5f0] pl-10 pr-4 text-sm text-[#1f1b16] placeholder:text-[#7b7266] focus:border-[#0f5c4d] focus:bg-[#fdfcf9] focus:outline-none"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-10 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
          >
            <option value="Semua">Semua kategori</option>
            {BOOK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#1f1b16]/10 bg-[#f7f5f0] px-3 text-xs font-medium text-[#5e554a] select-none">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 rounded accent-[#0f5c4d]"
            />
            Hanya yang tersedia
          </label>
        </div>

        {/* Results */}
        {loading ? (
          <CatalogGridSkeleton />
        ) : filteredBooks.length === 0 ? (
          <div className="surface-card rounded-xl py-16 text-center text-sm text-[#7b7266]">
            Tidak ada buku yang cocok dengan pencarian Anda
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredBooks.map((book) => {
              const available = book.availableStock > 0;
              return (
                <article
                  key={book.id}
                  className="surface-card flex flex-col justify-between rounded-xl p-5"
                >
                  <div className="flex items-start gap-3">
                    <BookCover
                      title={book.title}
                      coverImage={book.coverImage}
                      coverColor={book.coverColor}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="text-sm font-medium leading-snug text-[#1f1b16]">
                        {book.title}
                      </h2>
                      <p className="mt-1 truncate text-xs text-[#5e554a]">
                        {book.author}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#7b7266]">
                        {book.publisher} · {book.year}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#1f1b16]/8 pt-3 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="catalog-tag">{book.shelfCode}</span>
                      <span className="text-[#7b7266]">{book.category}</span>
                    </div>

                    {available ? (
                      <span className="tabular inline-flex items-center gap-1.5 font-medium text-[#15803d]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#15803d]" />
                        Tersedia ({book.availableStock})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-[#7b7266]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#7b7266]" />
                        Dipinjam
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
