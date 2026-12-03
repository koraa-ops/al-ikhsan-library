"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Download,
  Edit3,
  ImagePlus,
  Link2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import BookCover from "@/components/BookCover";
import BookImportModal from "@/components/BookImportModal";
import { ExcelImportIcon } from "@/components/icons/LibraryIcons";
import { TableRowsSkeleton } from "@/components/LoadingStates";
import { compressCoverImage } from "@/lib/imageUtils";
import { useLibrary } from "@/lib/LibraryContext";
import {
  BOOK_CATEGORIES,
  COVER_COLORS,
  type Book,
  type BookInput,
} from "@/types/library";

const EMPTY_FORM: BookInput = {
  isbn: "",
  title: "",
  author: "",
  publisher: "",
  year: new Date().getFullYear(),
  category: BOOK_CATEGORIES[0],
  shelfCode: "RAK-A01",
  totalStock: 1,
  availableStock: 1,
  coverColor: COVER_COLORS[0],
  coverImage: "",
};

export default function BukuPage() {
  const { books, loading, addBook, addBooksBulk, updateBook, deleteBook } =
    useLibrary();

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Semua");

  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [form, setForm] = useState<BookInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [coverInputMode, setCoverInputMode] = useState<"upload" | "url">("upload");
  const [compressedInfo, setCompressedInfo] = useState<string | null>(null);
  const coverFileInputRef = useRef<HTMLInputElement>(null);

  const filteredBooks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      if (selectedCategory !== "Semua" && b.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.shelfCode.toLowerCase().includes(q) ||
        b.publisher.toLowerCase().includes(q)
      );
    });
  }, [books, query, selectedCategory]);

  const openCreateModal = () => {
    setEditingBook(null);
    setForm({
      ...EMPTY_FORM,
      coverColor: COVER_COLORS[books.length % COVER_COLORS.length],
    });
    setCoverInputMode("upload");
    setCompressedInfo(null);
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (book: Book) => {
    setEditingBook(book);
    setForm({
      isbn: book.isbn,
      title: book.title,
      author: book.author,
      publisher: book.publisher,
      year: book.year,
      category: book.category,
      shelfCode: book.shelfCode,
      totalStock: book.totalStock,
      availableStock: book.availableStock,
      coverColor: book.coverColor,
      coverImage: book.coverImage || "",
    });
    setCoverInputMode(
      book.coverImage && book.coverImage.startsWith("http") ? "url" : "upload"
    );
    setCompressedInfo(null);
    setError(null);
    setModalOpen(true);
  };

  const handleCoverFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      const { dataUrl, sizeKb } = await compressCoverImage(file);
      setForm((prev) => ({ ...prev, coverImage: dataUrl }));
      setCompressedInfo(`Terkompresi otomatis (${sizeKb} KB)`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses gambar sampul"
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.isbn.trim()) {
      setError("Judul buku dan ISBN wajib diisi");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const sanitized: BookInput = {
        ...form,
        isbn: form.isbn.trim(),
        title: form.title.trim(),
        author: form.author.trim() || "Anonim",
        publisher: form.publisher.trim() || "-",
        shelfCode: form.shelfCode.trim().toUpperCase() || "RAK-A01",
        totalStock: Math.max(1, Number(form.totalStock) || 1),
        availableStock: Math.min(
          Math.max(1, Number(form.totalStock) || 1),
          Math.max(0, Number(form.availableStock) || 0)
        ),
        coverImage: form.coverImage?.trim() || "",
      };

      if (editingBook) {
        await updateBook(editingBook.id, sanitized);
      } else {
        await addBook(sanitized);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan buku");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (book: Book) => {
    if (!window.confirm(`Hapus buku "${book.title}" dari katalog perpustakaan?`)) {
      return;
    }
    await deleteBook(book.id);
    setToast(`Buku "${book.title}" dihapus`);
  };

  const handleExportExcel = async () => {
    const XLSX = await import("xlsx");
    const exportRows = filteredBooks.map((b) => ({
      ISBN: b.isbn,
      Judul: b.title,
      Penulis: b.author,
      Penerbit: b.publisher,
      Tahun: b.year,
      Kategori: b.category,
      "Kode Rak": b.shelfCode,
      "Stok Tersedia": b.availableStock,
      "Total Stok": b.totalStock,
    }));
    const ws = XLSX.utils.json_to_sheet(exportRows);
    ws["!cols"] = [
      { wch: 20 },
      { wch: 30 },
      { wch: 22 },
      { wch: 20 },
      { wch: 8 },
      { wch: 20 },
      { wch: 12 },
      { wch: 14 },
      { wch: 12 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Katalog Buku");
    const stamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `katalog-buku-${stamp}.xlsx`);
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#1f1b16]/8 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#1f1b16]">
            Katalog buku
          </h1>
          <p className="mt-1 text-sm text-[#5e554a]">
            Kelola judul, ISBN, kode rak, dan ketersediaan stok perpustakaan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredBooks.length === 0}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3.5 text-sm font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de] disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[#5e554a]" />
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3.5 text-sm font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
          >
            <ExcelImportIcon className="h-4 w-4 text-[#0f5c4d]" />
            Import Excel
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b]"
          >
            <Plus className="h-4 w-4" />
            Tambah buku
          </button>
        </div>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-[#15803d]/20 bg-[#15803d]/6 px-4 py-3 text-sm text-[#15803d]">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="rounded-lg p-1 opacity-70 transition-opacity hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7b7266]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, penulis, ISBN, atau rak"
            className="h-10 w-full rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] pl-10 pr-4 text-sm text-[#1f1b16] placeholder:text-[#7b7266] focus:border-[#0f5c4d] focus:outline-none"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="h-10 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
        >
          <option value="Semua">Semua kategori</option>
          {BOOK_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Book Table */}
      <div className="surface-card overflow-hidden rounded-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#1f1b16]/8 bg-[#f1eee7]/70 text-xs font-medium text-[#7b7266]">
                <th className="px-5 py-3">Buku</th>
                <th className="px-4 py-3">ISBN</th>
                <th className="px-4 py-3">Kategori & rak</th>
                <th className="px-4 py-3 text-right">Stok</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f1b16]/8">
              {loading ? (
                <TableRowsSkeleton rows={5} cols={5} />
              ) : (
                filteredBooks.map((book) => (
                <tr
                  key={book.id}
                  className="transition-colors duration-150 hover:bg-[#f7f5f0]"
                >
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <BookCover
                        title={book.title}
                        coverImage={book.coverImage}
                        coverColor={book.coverColor}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-[#1f1b16]">
                          {book.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#7b7266]">
                          {book.author} · {book.publisher} ({book.year})
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="tabular px-4 py-3.5 font-mono text-xs text-[#5e554a]">
                    {book.isbn}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-xs text-[#5e554a]">{book.category}</p>
                    <span className="catalog-tag mt-1">{book.shelfCode}</span>
                  </td>
                  <td className="tabular px-4 py-3.5 text-right font-mono text-xs">
                    <span
                      className={
                        book.availableStock > 0
                          ? "font-medium text-[#1f1b16]"
                          : "font-medium text-[#b91c1c]"
                      }
                    >
                      {book.availableStock} / {book.totalStock}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(book)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
                        title="Edit buku"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(book)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7b7266] transition-colors duration-150 hover:bg-[#b91c1c]/8 hover:text-[#b91c1c]"
                        title="Hapus buku"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
                ))
              )}

              {!loading && filteredBooks.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-sm text-[#7b7266]"
                  >
                    Tidak ada buku yang ditemukan
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1f1b16]/45 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#1f1b16]/12 bg-[#fdfcf9] p-6 shadow-[0_8px_24px_rgba(31,27,22,0.12)]">
            <div className="flex items-center justify-between border-b border-[#1f1b16]/8 pb-4">
              <h3 className="text-base font-medium text-[#1f1b16]">
                {editingBook ? "Edit data buku" : "Tambah buku baru"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#7b7266] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {error && (
                <div className="rounded-lg border border-[#b91c1c]/20 bg-[#b91c1c]/6 px-3 py-2 text-xs text-[#b91c1c]">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                  Judul buku *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Laskar Pelangi"
                  className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                    ISBN / kode buku *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.isbn}
                    onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                    placeholder="978-602-..."
                    className="tabular h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 font-mono text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                    Penulis
                  </label>
                  <input
                    type="text"
                    value={form.author}
                    onChange={(e) =>
                      setForm({ ...form, author: e.target.value })
                    }
                    placeholder="Nama penulis"
                    className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                    Penerbit
                  </label>
                  <input
                    type="text"
                    value={form.publisher}
                    onChange={(e) =>
                      setForm({ ...form, publisher: e.target.value })
                    }
                    placeholder="Nama penerbit"
                    className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                    Tahun terbit
                  </label>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    value={form.year}
                    onChange={(e) =>
                      setForm({ ...form, year: Number(e.target.value) })
                    }
                    className="tabular h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                    Kategori
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                  >
                    {BOOK_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                    Kode rak
                  </label>
                  <input
                    type="text"
                    value={form.shelfCode}
                    onChange={(e) =>
                      setForm({ ...form, shelfCode: e.target.value })
                    }
                    placeholder="RAK-A01"
                    className="tabular h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 font-mono text-sm uppercase text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                    Total stok
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={form.totalStock}
                    onChange={(e) => {
                      const total = Math.max(1, Number(e.target.value) || 1);
                      setForm({
                        ...form,
                        totalStock: total,
                        availableStock: editingBook
                          ? Math.min(form.availableStock, total)
                          : total,
                      });
                    }}
                    className="tabular h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#5e554a]">
                    Stok tersedia
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={form.totalStock}
                    value={form.availableStock}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        availableStock: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="tabular h-10 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-sm text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                  />
                </div>
              </div>

              {/* Cover Image Upload / URL */}
              <div className="rounded-xl border border-[#1f1b16]/10 bg-[#f7f5f0] p-4">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[#5e554a]">
                    Gambar sampul buku (opsional)
                  </label>
                  <div className="inline-flex rounded-md bg-[#ebe7de] p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setCoverInputMode("upload")}
                      className={`inline-flex h-6 items-center gap-1 rounded px-2 font-medium transition-colors duration-150 ${
                        coverInputMode === "upload"
                          ? "bg-[#fdfcf9] text-[#1f1b16]"
                          : "text-[#5e554a]"
                      }`}
                    >
                      <ImagePlus className="h-3 w-3" />
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverInputMode("url")}
                      className={`inline-flex h-6 items-center gap-1 rounded px-2 font-medium transition-colors duration-150 ${
                        coverInputMode === "url"
                          ? "bg-[#fdfcf9] text-[#1f1b16]"
                          : "text-[#5e554a]"
                      }`}
                    >
                      <Link2 className="h-3 w-3" />
                      URL
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex items-start gap-4">
                  <BookCover
                    title={form.title || "Buku"}
                    coverImage={form.coverImage}
                    coverColor={form.coverColor}
                    size="lg"
                  />

                  <div className="min-w-0 flex-1 space-y-2">
                    {coverInputMode === "upload" ? (
                      <>
                        <input
                          ref={coverFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleCoverFileChange}
                          className="hidden"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => coverFileInputRef.current?.click()}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-xs font-medium text-[#1f1b16] transition-colors duration-150 hover:bg-[#ebe7de]"
                          >
                            <ImagePlus className="h-3.5 w-3.5 text-[#0f5c4d]" />
                            Pilih foto sampul
                          </button>
                          {form.coverImage && (
                            <button
                              type="button"
                              onClick={() => {
                                setForm((prev) => ({ ...prev, coverImage: "" }));
                                setCompressedInfo(null);
                              }}
                              className="h-8 rounded-lg px-2 text-xs text-[#b91c1c] transition-colors duration-150 hover:bg-[#b91c1c]/8"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-[#7b7266]">
                          {compressedInfo ??
                            "JPG, PNG, atau WebP — otomatis dikompresi agar ringan"}
                        </p>
                      </>
                    ) : (
                      <>
                        <input
                          type="url"
                          value={
                            form.coverImage?.startsWith("data:")
                              ? ""
                              : form.coverImage || ""
                          }
                          onChange={(e) => {
                            setCompressedInfo(null);
                            setForm({ ...form, coverImage: e.target.value });
                          }}
                          placeholder="https://contoh.com/sampul-buku.jpg"
                          className="h-9 w-full rounded-lg border border-[#1f1b16]/14 bg-[#fdfcf9] px-3 text-xs text-[#1f1b16] focus:border-[#0f5c4d] focus:outline-none"
                        />
                        {form.coverImage && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((prev) => ({ ...prev, coverImage: "" }))
                            }
                            className="text-xs text-[#b91c1c] hover:underline"
                          >
                            Hapus gambar
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#5e554a]">
                  Warna sampul cadangan
                </label>
                <div className="flex flex-wrap gap-2">
                  {COVER_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setForm({ ...form, coverColor: color })}
                      className={`h-7 w-7 rounded-md transition-opacity duration-150 ${
                        form.coverColor === color
                          ? "ring-2 ring-[#1f1b16] ring-offset-2 ring-offset-[#fdfcf9]"
                          : "opacity-75 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 rounded-lg border border-[#1f1b16]/12 bg-[#fdfcf9] px-4 text-sm font-medium text-[#5e554a] transition-colors duration-150 hover:bg-[#ebe7de] hover:text-[#1f1b16]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-lg bg-[#0f5c4d] px-4 text-sm font-medium text-[#fdfcf9] transition-colors duration-150 hover:bg-[#0b473b] disabled:opacity-50"
                >
                  {saving ? "Menyimpan" : "Simpan buku"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {importModalOpen && (
        <BookImportModal
          existingBooks={books}
          onClose={() => setImportModalOpen(false)}
          onImport={addBooksBulk}
          onSuccessMessage={(msg) => setToast(msg)}
        />
      )}
    </div>
  );
}
